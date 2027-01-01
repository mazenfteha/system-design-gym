from uuid import UUID

from app.auth import User
from app.database import pool
from app.errors import AppError
from app.notifications import notify
from datetime import datetime, timezone

from psycopg.errors import UniqueViolation


def book_slot(patient_id: UUID, slot_id: UUID) -> tuple[dict, bool]:
        with pool.connection() as conn:
        # Lock
        slot = conn.execute(
            "SELECT * FROM appointment_slot WHERE id = %s FOR UPDATE",
            (slot_id,),
        ).fetchone()
        if slot is None:
            raise AppError("SLOT_NOT_FOUND")

        # Check
        active = conn.execute(
            "SELECT * FROM booking WHERE slot_id = %s AND status = 'CONFIRMED'",
            (slot_id,),
        ).fetchone()
        if active is not None:
            if active["patient_id"] == patient_id:
                return active, False
            raise AppError("SLOT_TAKEN")
        if slot["status"] == "BLOCKED":
            raise AppError("SLOT_BLOCKED")
        if slot["start_time"] <= datetime.now(timezone.utc):
            raise AppError("SLOT_IN_PAST")

        # Write
        try:
            booking = conn.execute(
                """
                INSERT INTO booking (slot_id, patient_id)
                VALUES (%s, %s)
                RETURNING *
                """,
                (slot_id, patient_id),
            ).fetchone()
        except UniqueViolation:
            raise AppError("SLOT_TAKEN")

    # Committed. Notify both people.
    notify("patient", patient_id, f"Booking {booking['id']} is confirmed")
    notify("doctor", slot["doctor_id"], f"Slot {slot_id} was booked")
    return booking, True
        


def cancel_booking(user: User, booking_id: UUID) -> dict:
    """Workflow: "Cancel a booking" in 05-workflows.md."""
    with pool.connection() as conn:
        # Lock
        slot = conn.execute(
            """
            SELECT s.id, s.doctor_id
            FROM appointment_slot s
            JOIN booking b ON b.slot_id = s.id
            WHERE b.id = %s
            FOR UPDATE OF s
            """,
            (booking_id,),
        ).fetchone()
        if slot is None:
            raise AppError("BOOKING_NOT_FOUND")

        # Check, reading the booking only now that we hold the lock
        booking = conn.execute(
            "SELECT * FROM booking WHERE id = %s", (booking_id,)
        ).fetchone()
        owner_id = booking["patient_id"] if user.role == "patient" else slot["doctor_id"]
        if owner_id != user.id:
            raise AppError("BOOKING_NOT_FOUND")
        if booking["status"] != "CONFIRMED":
            return booking

        # Write
        new_status = (
            "CANCELLED_BY_PATIENT" if user.role == "patient" else "CANCELLED_BY_DOCTOR"
        )
        booking = conn.execute(
            """
            UPDATE booking SET status = %s, cancelled_at = now()
            WHERE id = %s
            RETURNING *
            """,
            (new_status, booking_id),
        ).fetchone()
        if user.role == "doctor":
            conn.execute(
                "UPDATE appointment_slot SET status = 'BLOCKED' WHERE id = %s",
                (slot["id"],),
            )

    # Committed. Notify the other person.
    if user.role == "patient":
        notify("doctor", slot["doctor_id"], f"Booking {booking_id} was cancelled by the patient")
    else:
        notify("patient", booking["patient_id"], f"Booking {booking_id} was cancelled by the doctor")
    return booking
