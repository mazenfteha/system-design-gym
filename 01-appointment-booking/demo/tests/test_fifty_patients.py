"""BR-1 under load: 50 patients book the same slot at once."""

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from tests.helpers import book, confirmed_bookings, new_patient, new_slot

PATIENTS = 50


def test_fifty_patients_one_slot(client, db):
    _, slot_id = new_slot(db)
    patient_ids = [new_patient(db) for _ in range(PATIENTS)]
    start = Barrier(PATIENTS)

    def book_at_once(patient_id):
        start.wait(timeout=10)
        return book(client, patient_id, slot_id)

    with ThreadPoolExecutor(PATIENTS) as threads:
        responses = list(threads.map(book_at_once, patient_ids))

    winners = [r for r in responses if r.status_code == 201]
    losers = [r for r in responses if r.status_code != 201]

    assert len(winners) == 1
    assert all(r.status_code == 409 for r in losers)
    assert all(r.json() == {"code": "SLOT_TAKEN"} for r in losers)
    assert confirmed_bookings(db, slot_id) == 1
