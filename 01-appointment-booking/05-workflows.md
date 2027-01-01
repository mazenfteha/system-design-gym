# Appointment Booking: Workflows

Every workflow that changes data follows the same pattern:

> **Who → Lock → Check → Write → Commit → Notify**

All three workflows lock the same slot row, so booking, cancelling, and blocking the same slot happen one at a time.

## Book a slot

1. Identify the patient from the token.
2. Start a transaction and lock the slot row. If it doesn't exist, return `SLOT_NOT_FOUND`.
3. Check the slot:
   - This patient already holds it: return the existing booking.
   - Another patient holds it: return `SLOT_TAKEN`.
   - It's blocked: return `SLOT_BLOCKED`.
   - It's in the past: return `SLOT_IN_PAST`.
4. Create the booking as `CONFIRMED`.
5. Commit.
6. Notify the patient and the doctor.

The unique constraint on active bookings stays as a safety net in case any code path skips the lock.

## Cancel a booking

1. Identify the user and their role from the token.
2. Start a transaction, find the booking, and lock its slot row.
3. Read the booking after taking the lock, then check it:
   - It doesn't exist or isn't theirs: return `BOOKING_NOT_FOUND`.
   - It's already cancelled: return it unchanged.
4. Update the data:
   - Patient: set the booking to `CANCELLED_BY_PATIENT`. The slot stays `OPEN`.
   - Doctor: set the booking to `CANCELLED_BY_DOCTOR` and the slot to `BLOCKED`.
5. Commit.
6. Notify the other person.

## Block a slot

1. Identify the doctor from the token.
2. Start a transaction and lock the slot row.
3. Check the slot:
   - It doesn't exist or isn't theirs: return `SLOT_NOT_FOUND`.
   - It's already blocked: return it unchanged.
   - It has an active booking: return `SLOT_BOOKED`.
4. Set the slot to `BLOCKED`.
5. Commit.

## If a step fails

- **Before the commit:** the transaction rolls back and nothing changes.
- **After the commit, while notifying:** the change stays, and the notification is retried separately.
