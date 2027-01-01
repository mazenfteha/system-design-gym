-- Fixed ids, so they are easy to paste while trying the API.

INSERT INTO patient (id, full_name, email, password_hash) VALUES
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Patient One', 'patient1@example.com', 'fake'),
    ('aaaaaaaa-0000-0000-0000-000000000002', 'Patient Two', 'patient2@example.com', 'fake');

INSERT INTO doctor (id, full_name, specialty, email, password_hash) VALUES
    ('dddddddd-0000-0000-0000-000000000001', 'Doctor One', 'Cardiology', 'doctor1@example.com', 'fake'),
    ('dddddddd-0000-0000-0000-000000000002', 'Doctor Two', 'Dermatology', 'doctor2@example.com', 'fake');

-- Doctor One: three future slots, then one in the past.
INSERT INTO appointment_slot (id, doctor_id, start_time, end_time)
SELECT slot.id::uuid,
       'dddddddd-0000-0000-0000-000000000001',
       date_trunc('hour', now()) + slot.starts_in,
       date_trunc('hour', now()) + slot.starts_in + interval '30 minutes'
FROM (VALUES
    ('55555555-0000-0000-0000-000000000001', interval '30 days'),
    ('55555555-0000-0000-0000-000000000002', interval '30 days 1 hour'),
    ('55555555-0000-0000-0000-000000000003', interval '30 days 2 hours'),
    ('55555555-0000-0000-0000-000000000004', interval '-1 day')
) AS slot (id, starts_in);
