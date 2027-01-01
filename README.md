# System Design Gym

System design practice, one problem at a time. Each problem starts with the requirements, gets a simple design, and is then tested against the things that go wrong in production.

![The path for every problem: requirements, design, stress test, documentation, and demo. When the stress test finds a weak spot, the design is fixed and tested again.](assets/learning-path.svg)

## Problems

| # | Problem | Main lesson | Status |
|---|---|---|---|
| 01 | [Appointment Booking](01-appointment-booking/) | Race conditions: lock before you check | Design complete, demo in progress |
| 02 | [URL Shortener](02-url-shortener/) | Unique codes, and designing for far more reads than writes | Design complete, implementation next |

## Principles

- Understand the requirements before choosing technology.
- Start with the simplest design that is correct.
- Let the database protect the rules that must never break.
- Add caches, queues, and services only when a requirement needs them.
- Every decision has a reason and a trade-off.

## Diagrams

The illustrations are made with [Archify](https://github.com/tt-a1i/archify). Each one is stored as an SVG, with an interactive HTML version next to it that you can download and open in a browser.
