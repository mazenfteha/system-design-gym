# Appointment Booking

Patients book appointments with a clinic's doctors. It sounds simple, until two people want the same slot at the same second.

**Main lesson:** race conditions, and why you lock before you check.

![A doctor and a patient request the same slot. The first request locks the slot row, and the second waits, then sees the slot is blocked and is rejected.](assets/slot-lock.svg)

If the patient's request gets the lock first, the result flips: the booking is created, and the doctor is told that the slot is already booked.

## What can go wrong

| Incident | Fix |
|---|---|
| The booking is saved, but the patient loses connection and taps Book again | Return their existing booking instead of an error |
| A doctor cancels, and the slot reopens for someone else | The doctor's cancellation also blocks the slot |
| A doctor blocks a slot while a patient books it | Both requests lock the slot row before checking it |

## Key decisions

- **The database prevents double booking.** A unique constraint allows one confirmed booking per slot.
- **The constraint isn't enough on its own.** It can't stop a booking on a slot that is being blocked, so both actions lock the slot first.
- **Each fact is stored once.** The slot says whether the doctor offers the time. The booking says whether a patient has taken it.

Every workflow that changes data follows one pattern:

> **Who → Lock → Check → Write → Commit → Notify**

## Documents

1. [Requirements](01-requirements.md)
2. [Database design](02-database-design.md)
3. [API design](03-api-design.md)
4. [Design validation](04-validation.md)
5. [Workflows](05-workflows.md)
6. [Diagrams](06-diagrams.md)

## Demo

**Status: in progress.** The [demo](demo/) uses FastAPI and PostgreSQL. It covers booking, cancelling, and blocking a slot, with tests for the three incidents and for 50 patients booking the same slot at once.
