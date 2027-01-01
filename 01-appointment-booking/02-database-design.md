# Appointment Booking: Database Design

Business rules (BR-x) are defined in [01-requirements.md](01-requirements.md).

## Entity relationship diagram

```mermaid
erDiagram
    DOCTOR ||--o{ DOCTOR_SCHEDULE : "works"
    DOCTOR ||--o{ APPOINTMENT_SLOT : "offers"
    APPOINTMENT_SLOT ||--o{ BOOKING : "reserved by"
    PATIENT ||--o{ BOOKING : "makes"

    PATIENT {
        uuid id PK
        text full_name
        text email UK
        text password_hash
        timestamptz created_at
    }

    DOCTOR {
        uuid id PK
        text full_name
        text specialty
        text email UK
        text password_hash
        timestamptz created_at
    }

    DOCTOR_SCHEDULE {
        uuid id PK
        uuid doctor_id FK
        smallint day_of_week "0 = Sunday, 6 = Saturday"
        time start_time
        time end_time
        smallint slot_duration_minutes
    }

    APPOINTMENT_SLOT {
        uuid id PK
        uuid doctor_id FK
        timestamptz start_time
        timestamptz end_time
        text status "OPEN, BLOCKED"
    }

    BOOKING {
        uuid id PK
        uuid slot_id FK
        uuid patient_id FK
        text status "CONFIRMED, CANCELLED_BY_PATIENT, CANCELLED_BY_DOCTOR"
        timestamptz created_at
        timestamptz cancelled_at "nullable"
    }
```

A slot can have many bookings over time, but only one `CONFIRMED` booking. The slot status says whether the doctor offers the time. The booking says whether a patient has taken it.

## Constraints

| Table | Constraint | Why |
|---|---|---|
| Booking | Unique `slot_id` where status is `CONFIRMED` | Prevents double booking, even with simultaneous requests (BR-1) |
| AppointmentSlot | No overlapping slots for the same doctor (exclusion constraint) | A doctor can't be in two appointments at once |
| DoctorSchedule | Unique (`doctor_id`, `day_of_week`) | One set of working hours per day |
| AppointmentSlot, DoctorSchedule | `end_time > start_time` | Rejects invalid intervals |

## Indexes

| Table | Columns | Query it supports |
|---|---|---|
| Booking | `patient_id` | A patient's bookings |

The constraints above already create the indexes needed to look up slots by doctor and bookings by slot.

## Design decisions

| Decision | Why | Trade-off |
|---|---|---|
| Slots are stored, not calculated on each search | A booking can reference a real row | Slots must be generated ahead of time |
| No `is_available` column | It could disagree with the bookings | Listing available slots needs a join |
| Slot status is only `OPEN` or `BLOCKED` | A doctor's cancellation must not reopen the slot, and a `BOOKED` status would duplicate the bookings table | Availability depends on two tables |
| Booking and blocking lock the slot row before checking it | Otherwise a slot can end up both blocked and booked | Requests for the same slot wait for each other |
| The database prevents double booking | Two requests can both pass an application check | The service must handle the constraint error |
