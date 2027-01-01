# Appointment Booking: API Design

All endpoints require a signed-in user. The user's identity and role come from the token, never from the path or body.

## Endpoints

| Operation | Endpoint | Who |
|---|---|---|
| List a doctor's available slots | `GET /v1/doctors/:doctorId/available-slots` | Patient |
| Book a slot | `POST /v1/bookings` | Patient |
| List my bookings | `GET /v1/bookings` | Patient or doctor, own bookings only |
| Cancel a booking | `POST /v1/bookings/:bookingId/cancel` | The booking's patient or doctor |
| Block a slot | `POST /v1/slots/:slotId/block` | The slot's doctor |

Sign-up, sign-in, browsing doctors, and setting working hours are also needed, but aren't detailed here.

## Book a slot

```text
POST /v1/bookings
{ "slotId": "..." }
```

| Case | Status | Error code |
|---|---|---|
| Booking created | `201` | |
| The patient already holds this slot | `200` with the existing booking | |
| Another patient has the slot | `409` | `SLOT_TAKEN` |
| The doctor blocked the slot | `409` | `SLOT_BLOCKED` |
| The slot is in the past | `409` | `SLOT_IN_PAST` |
| The slot doesn't exist | `404` | `SLOT_NOT_FOUND` |

## Cancel a booking

| Case | Status | Error code |
|---|---|---|
| Cancelled | `200` | |
| Already cancelled | `200` with the unchanged booking | |
| The booking doesn't exist or belongs to someone else | `404` | `BOOKING_NOT_FOUND` |

The server sets the status from the user's role. When a doctor cancels, the slot is also blocked.

## Block a slot

| Case | Status | Error code |
|---|---|---|
| Blocked | `200` | |
| Already blocked | `200` with the unchanged slot | |
| A patient has booked the slot | `409` | `SLOT_BOOKED` |
| The slot doesn't exist or belongs to another doctor | `404` | `SLOT_NOT_FOUND` |

After `SLOT_BOOKED`, the doctor can cancel the appointment, which also blocks the slot.

## Design decisions

| Decision | Why |
|---|---|
| `POST .../cancel` instead of `PATCH` | Cancelling checks ownership and may block the slot. The client shouldn't choose the status. |
| `409` responses include an error code | The app needs to tell a taken slot from a blocked one |
| `404` for someone else's booking or slot | It doesn't reveal that the record exists |
