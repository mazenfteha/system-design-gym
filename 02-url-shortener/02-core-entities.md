# URL Shortener: Core Entities

| Entity | What it is |
|---|---|
| Long URL | The original address |
| Short URL | Our domain plus a short code that points to the long URL |
| User | The person who created the short URL |

The long URL and its short code always belong together, so they share one table.

![Data model with a users table and a urls table. Each URL can have one optional creator.](assets/core-entities.svg)

## Notes

- **`short_code` is the primary key.** That guarantees uniqueness and makes lookups by code fast.
- **A custom alias is stored in `short_code` too.** Aliases and generated codes share the same address space, so one rule covers both.
- **`expires_at` is empty** when a link never expires.
- **`created_by` is empty for now**, because accounts are out of scope. The `users` table shows where they would fit.
