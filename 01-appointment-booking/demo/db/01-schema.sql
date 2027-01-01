-- Follows ../../02-database-design.md

-- Lets the exclusion constraint compare doctor_id with "=" in a GiST index.
CREATE EXTENSION btree_gist;

CREATE TABLE patient (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name     text NOT NULL,
    email         text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE doctor (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name     text NOT NULL,
    specialty     text NOT NULL,
    email         text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE doctor_schedule (
    id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id             uuid NOT NULL REFERENCES doctor (id),
    day_of_week           smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0 = Sunday
    start_time            time NOT NULL,
    end_time              time NOT NULL,
    slot_duration_minutes smallint NOT NULL CHECK (slot_duration_minutes > 0),
    UNIQUE (doctor_id, day_of_week),
    CHECK (end_time > start_time)
);

CREATE TABLE appointment_slot (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id  uuid NOT NULL REFERENCES doctor (id),
    start_time timestamptz NOT NULL,
    end_time   timestamptz NOT NULL,
    status     text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'BLOCKED')),
    CHECK (end_time > start_time),
    CONSTRAINT no_overlapping_slots EXCLUDE USING gist (
        doctor_id WITH =,
        tstzrange(start_time, end_time) WITH &&
    )
);

CREATE TABLE booking (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slot_id      uuid NOT NULL REFERENCES appointment_slot (id),
    patient_id   uuid NOT NULL REFERENCES patient (id),
    status       text NOT NULL DEFAULT 'CONFIRMED'
                 CHECK (status IN ('CONFIRMED', 'CANCELLED_BY_PATIENT', 'CANCELLED_BY_DOCTOR')),
    created_at   timestamptz NOT NULL DEFAULT now(),
    cancelled_at timestamptz
);

-- BR-1: a slot has at most one active booking.
CREATE UNIQUE INDEX one_confirmed_booking_per_slot
    ON booking (slot_id) WHERE status = 'CONFIRMED';

CREATE INDEX booking_patient_id ON booking (patient_id);
