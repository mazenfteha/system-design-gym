# Appointment Booking: Requirements

## Problem

A clinic has multiple doctors. Patients need to find a free appointment and book it, and the clinic must never give the same appointment to two patients.

## What each actor can do

**Patient**
- Browse doctors and their available slots
- Book a slot
- View and cancel their own bookings

**Doctor**
- Set their weekly working hours, which the system uses to generate slots
- View and cancel their own appointments
- Block a slot they can no longer offer

Both sign up and sign in.

## Business rules

| ID | Rule |
|---|---|
| BR-1 | A slot has at most one active booking at a time. |
| BR-2 | A slot is available when it is open, in the future, and has no active booking. Whether it is booked is derived, not stored. |
| BR-3 | Patients can cancel only their own bookings. Doctors can cancel only their own appointments. |
| BR-4 | Cancelling changes the booking's status and never deletes it. |
| BR-5 | Cancelling twice is safe and has no additional effect. |
| BR-6 | Changing working hours affects only slots generated afterwards. Existing slots and bookings stay as they are. |
| BR-7 | When a patient cancels, the slot becomes available again. When a doctor cancels, the slot is blocked. |
| BR-8 | A doctor can't block a booked slot without explicitly cancelling the appointment. |
| BR-9 | If a patient repeats a booking they already hold, they get the existing booking back, not an error. |

## Technical rules

- The user's identity comes from authentication, never from the request body.
- When two patients book the same slot at once, the database guarantees that only one succeeds.
- A failed notification never undoes a booking or cancellation.
- Modular monolith with PostgreSQL. No Redis, Kafka, or microservices.

## Later

These are left out of the first version to keep it simple.

- **Rescheduling:** the doctor proposes a new slot and the patient decides. Both slots stay reserved meanwhile, and the request expires after a set period, which cancels the appointment.
- **Schedule change approval:** the doctor reviews the affected unbooked slots before a change applies to them. Only one change can be pending per doctor.
