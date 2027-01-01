"""Every test creates its own doctor, patients, and slot, so tests never collide."""

import time
from uuid import uuid4


def new_patient(db):
    return db.execute(
        """
        INSERT INTO patient (full_name, email, password_hash)
        VALUES ('Test Patient', %s, 'fake') RETURNING id
        """,
        (f"{uuid4()}@example.com",),
    ).fetchone()["id"]


def new_slot(db):
    """Creates a doctor with one open slot tomorrow. Returns (doctor_id, slot_id)."""
    doctor_id = db.execute(
        """
        INSERT INTO doctor (full_name, specialty, email, password_hash)
        VALUES ('Test Doctor', 'Testing', %s, 'fake') RETURNING id
        """,
        (f"{uuid4()}@example.com",),
    ).fetchone()["id"]
    slot_id = db.execute(
        """
        INSERT INTO appointment_slot (doctor_id, start_time, end_time)
        VALUES (%s, now() + interval '1 day', now() + interval '1 day 30 minutes')
        RETURNING id
        """,
        (doctor_id,),
    ).fetchone()["id"]
    return doctor_id, slot_id


def book(client, patient_id, slot_id):
    return client.post(
        "/v1/bookings",
        json={"slotId": str(slot_id)},
        headers={"Authorization": f"Bearer patient:{patient_id}"},
    )


def cancel_as_doctor(client, doctor_id, booking_id):
    return client.post(
        f"/v1/bookings/{booking_id}/cancel",
        headers={"Authorization": f"Bearer doctor:{doctor_id}"},
    )


def block(client, doctor_id, slot_id):
    return client.post(
        f"/v1/slots/{slot_id}/block",
        headers={"Authorization": f"Bearer doctor:{doctor_id}"},
    )


def slot_status(db, slot_id):
    return db.execute(
        "SELECT status FROM appointment_slot WHERE id = %s", (slot_id,)
    ).fetchone()["status"]


def confirmed_bookings(db, slot_id):
    return db.execute(
        "SELECT count(*) AS n FROM booking WHERE slot_id = %s AND status = 'CONFIRMED'",
        (slot_id,),
    ).fetchone()["n"]


def wait_until_stuck_or_done(db, holder, request):
    """Waits until `request` is waiting for a lock held by `holder`, or has finished.

    A request that finishes here did not wait. The test's assertions judge its answer.
    """
    deadline = time.monotonic() + 5
    while time.monotonic() < deadline:
        if request.done():
            return
        waiting = db.execute(
            "SELECT 1 FROM pg_stat_activity WHERE %s = ANY(pg_blocking_pids(pid))",
            (holder.info.backend_pid,),
        ).fetchone()
        if waiting:
            return
        time.sleep(0.02)
    raise AssertionError("The request neither finished nor waited for the lock")
