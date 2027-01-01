from contextlib import asynccontextmanager
from uuid import UUID

from fastapi import Depends, FastAPI, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.auth import User, current_doctor, current_patient, current_user
from app.bookings import book_slot, cancel_booking
from app.database import pool
from app.errors import AppError
from app.slots import block_slot


@asynccontextmanager
async def lifespan(app: FastAPI):
    pool.open(wait=True)
    yield
    pool.close()


app = FastAPI(title="Appointment Booking", lifespan=lifespan)


@app.exception_handler(AppError)
def handle_app_error(request: Request, error: AppError) -> JSONResponse:
    return JSONResponse(status_code=error.http_status, content={"code": error.code})


class BookSlotRequest(BaseModel):
    slotId: UUID


# The endpoints are plain `def`, so FastAPI runs each request in its own thread.


@app.post("/v1/bookings", status_code=201)
def book(
    body: BookSlotRequest,
    response: Response,
    patient: User = Depends(current_patient),
) -> dict:
    booking, created = book_slot(patient.id, body.slotId)
    if not created:
        response.status_code = 200
    return booking_json(booking)


@app.post("/v1/bookings/{booking_id}/cancel")
def cancel(booking_id: UUID, user: User = Depends(current_user)) -> dict:
    return booking_json(cancel_booking(user, booking_id))


@app.post("/v1/slots/{slot_id}/block")
def block(slot_id: UUID, doctor: User = Depends(current_doctor)) -> dict:
    return slot_json(block_slot(doctor.id, slot_id))


def booking_json(booking: dict) -> dict:
    return {
        "id": booking["id"],
        "slotId": booking["slot_id"],
        "patientId": booking["patient_id"],
        "status": booking["status"],
        "createdAt": booking["created_at"],
        "cancelledAt": booking["cancelled_at"],
    }


def slot_json(slot: dict) -> dict:
    return {
        "id": slot["id"],
        "doctorId": slot["doctor_id"],
        "startTime": slot["start_time"],
        "endTime": slot["end_time"],
        "status": slot["status"],
    }
