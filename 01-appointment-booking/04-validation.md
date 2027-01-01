# Appointment Booking: Design Validation

Realistic incidents tested against the design, and what changed because of them.

| Incident | What went wrong | Fix |
|---|---|---|
| **Lost response.** The booking is saved, but the patient's connection drops and they tap Book again. | The patient is told the slot is taken, when they are the one who took it. | If the same patient already holds the slot, return their existing booking. |
| **Sick doctor.** The doctor cancels a 10:00 appointment. | The slot reopens and another patient books it. | Add a slot status. A doctor's cancellation also blocks the slot, in the same transaction. |
| **Same second.** A doctor blocks a slot while a patient books it. | Both checks pass, so the slot ends up blocked and booked. | Both requests lock the slot row before checking it. |

## Why the unique constraint isn't enough

The unique constraint stops two bookings on one slot. In the third incident there is only one booking, so the constraint has nothing to reject. The problem is check-then-act: each request acts on something it read earlier that is no longer true. The row lock makes the second request wait and then read the current state.

## When the booking wins the race

If the booking gets the lock first, the block request is rejected and the doctor is told that the slot was just booked. The doctor can then choose to cancel the appointment and block the slot.
