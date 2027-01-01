"""The three incidents in 04-validation.md."""

import os
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import psycopg

from tests.helpers import (
    block,
    book,
    cancel_as_doctor,
    confirmed_bookings,
    new_patient,
    new_slot,
    slot_status,
    wait_until_stuck_or_done,
)


def test_lost_response_booking_again_returns_the_same_booking(client, db):
    _, slot_id = new_slot(db)
    patient_id = new_patient(db)

    first = book(client, patient_id, slot_id)
    retry = book(client, patient_id, slot_id)

    assert first.status_code == 201
    assert retry.status_code == 200
    assert retry.json() == first.json()
    assert confirmed_bookings(db, slot_id) == 1


def test_sick_doctor_cancelled_slot_cannot_be_booked_again(client, db):
    doctor_id, slot_id = new_slot(db)
    booking = book(client, new_patient(db), slot_id).json()

    cancelled = cancel_as_doctor(client, doctor_id, booking["id"])
    second_patient = book(client, new_patient(db), slot_id)

    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "CANCELLED_BY_DOCTOR"
    assert slot_status(db, slot_id) == "BLOCKED"
    assert second_patient.status_code == 409
    assert second_patient.json() == {"code": "SLOT_BLOCKED"}


# Same second. The first two tests force the exact overlap: one side is played
# with plain SQL and kept uncommitted while the other side's request arrives.


def test_same_second_block_first(client, db):
    _, slot_id = new_slot(db)
    patient_id = new_patient(db)

    with (
        ThreadPoolExecutor(1) as threads,
        psycopg.connect(os.environ["DATABASE_URL"]) as doctor,
    ):
        doctor.execute(
            "UPDATE appointment_slot SET status = 'BLOCKED' WHERE id = %s", (slot_id,)
        )
        booking_request = threads.submit(book, client, patient_id, slot_id)
        wait_until_stuck_or_done(db, doctor, booking_request)
        doctor.commit()
        response = booking_request.result(timeout=10)

    assert response.status_code == 409
    assert response.json() == {"code": "SLOT_BLOCKED"}
    assert confirmed_bookings(db, slot_id) == 0


def test_same_second_booking_first(client, db):
    doctor_id, slot_id = new_slot(db)
    patient_id = new_patient(db)

    with (
        ThreadPoolExecutor(1) as threads,
        psycopg.connect(os.environ["DATABASE_URL"]) as patient,
    ):
        patient.execute(
            "SELECT 1 FROM appointment_slot WHERE id = %s FOR UPDATE", (slot_id,)
        )
        patient.execute(
            "INSERT INTO booking (slot_id, patient_id) VALUES (%s, %s)",
            (slot_id, patient_id),
        )
        block_request = threads.submit(block, client, doctor_id, slot_id)
        wait_until_stuck_or_done(db, patient, block_request)
        patient.commit()
        response = block_request.result(timeout=10)

    assert response.status_code == 409
    assert response.json() == {"code": "SLOT_BOOKED"}
    assert slot_status(db, slot_id) == "OPEN"


def test_same_second_real_race_has_exactly_one_winner(client, db):
    """Both real endpoints at once. Either may win, so repeat it 20 times."""
    for _ in range(20):
        doctor_id, slot_id = new_slot(db)
        patient_id = new_patient(db)
        start = Barrier(2)

        def at_once(request, user_id):
            start.wait(timeout=10)
            return request(client, user_id, slot_id)

        with ThreadPoolExecutor(2) as threads:
            booking = threads.submit(at_once, book, patient_id)
            blocking = threads.submit(at_once, block, doctor_id)
            booked, blocked = booking.result(), blocking.result()

        if booked.status_code == 201:
            assert blocked.status_code == 409
            assert blocked.json() == {"code": "SLOT_BOOKED"}
            assert slot_status(db, slot_id) == "OPEN"
            assert confirmed_bookings(db, slot_id) == 1
        else:
            assert booked.status_code == 409
            assert booked.json() == {"code": "SLOT_BLOCKED"}
            assert blocked.status_code == 200
            assert slot_status(db, slot_id) == "BLOCKED"
            assert confirmed_bookings(db, slot_id) == 0
