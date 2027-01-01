from uuid import UUID

from app.database import pool
from app.errors import AppError


def block_slot(doctor_id: UUID, slot_id: UUID) -> dict:
    """Workflow: "Block a slot" in 05-workflows.md."""
    with pool.connection() as conn:
        # Lock
        slot = conn.execute(
            "SELECT * FROM appointment_slot WHERE id = %s FOR UPDATE", (slot_id,)
        ).fetchone()

        # Check
        if slot is None or slot["doctor_id"] != doctor_id:
            raise AppError("SLOT_NOT_FOUND")
        if slot["status"] == "BLOCKED":
            return slot
        active_booking = conn.execute(
            "SELECT 1 FROM booking WHERE slot_id = %s AND status = 'CONFIRMED'",
            (slot_id,),
        ).fetchone()
        if active_booking is not None:
            raise AppError("SLOT_BOOKED")

        # Write
        return conn.execute(
            "UPDATE appointment_slot SET status = 'BLOCKED' WHERE id = %s RETURNING *",
            (slot_id,),
        ).fetchone()
