# Appointment Booking: Diagrams

The ERD is in [02-database-design.md](02-database-design.md).

## Booking states

```mermaid
stateDiagram-v2
    [*] --> CONFIRMED : patient books
    CONFIRMED --> CANCELLED_BY_PATIENT : patient cancels
    CONFIRMED --> CANCELLED_BY_DOCTOR : doctor cancels
    CANCELLED_BY_PATIENT --> [*]
    CANCELLED_BY_DOCTOR --> [*]
```

A cancelled booking never becomes active again. Booking the slot again creates a new booking.

## Slot states

```mermaid
stateDiagram-v2
    [*] --> OPEN : slot generated
    OPEN --> BLOCKED : doctor blocks the slot
    OPEN --> BLOCKED : doctor cancels the appointment
```

There is no `BOOKED` state, because the bookings table already holds that information.

## Booking a slot

```mermaid
sequenceDiagram
    actor Patient
    participant API
    participant DB as PostgreSQL
    participant Notify as Notifications

    Patient->>API: POST /v1/bookings
    API->>API: Identify patient from token
    API->>DB: Begin and lock slot row
    DB-->>API: Slot and its active booking

    alt Slot is available
        API->>DB: Create CONFIRMED booking
        API->>DB: Commit
        API-->>Patient: 201 Created
        API->>Notify: Booking confirmed
    else Patient already holds it
        API->>DB: Roll back
        API-->>Patient: 200 with existing booking
    else Taken, blocked, or in the past
        API->>DB: Roll back
        API-->>Patient: 409 with error code
    end
```

## Architecture

```mermaid
flowchart LR
    P[Patient app] --> API
    D[Doctor app] --> API

    subgraph Monolith[Modular monolith]
        API[API and auth]
        API --> S[Schedules and slots]
        API --> B[Bookings]
        B --> N[Notifications]
    end

    S --> DB[(PostgreSQL)]
    B --> DB
    N --> X[Notification provider]
```

One application and one database are enough here. Booking, cancelling, and blocking need a single transaction across slots and bookings, which is simple when both live in the same database.
