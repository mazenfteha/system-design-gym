# URL Shortener

A service like Bitly: it turns a long URL into a short one, and redirects anyone who opens it. Creating a link is rare, while opening one happens all the time.

**Main lesson:** generating unique codes, and designing for far more reads than writes.

![The scaled design. Creators and visitors enter through an API gateway. Writes and redirects go to separate services, with a shared counter, a cache, and a PostgreSQL primary and replica.](assets/scaled-architecture.svg)

This is where the design ends up. It [starts](04-high-level-design.md) with one server and one database, and each part is added only when it's needed.

## Key decisions

- **A counter in base62 generates the codes.** Numbers never repeat, and six characters cover about 56.8 billion links.
- **The database has the final say on uniqueness.** The short code is the primary key, so a duplicate can never be saved.
- **Redirects use `302`, not `301`.** Links can expire, so browsers must ask our server each time.
- **Popular links are cached.** Most clicks never reach the database.
- **There's no sharding.** One billion links take about 500 GB, which fits on one server.

## Documents

1. [Requirements](01-requirements.md)
2. [Core entities](02-core-entities.md)
3. [API design](03-api-design.md)
4. [High-level design](04-high-level-design.md)
5. [Deep dives](05-deep-dives.md)

## Implementation

**Status: not started.** It will be built in phases, from the basic setup to the high-level design and then the deep dives.

## Credit

Based on studying [Design a URL Shortener Like Bitly](https://www.hellointerview.com/learn/system-design/problem-breakdowns/bitly) by Hello Interview. The text and diagrams here are our own.
