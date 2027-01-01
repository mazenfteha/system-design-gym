# URL Shortener: High-Level Design

The simplest design that meets every functional requirement is one server and one database. Scale comes later, in the [deep dives](05-deep-dives.md).

![One server handles both creating links and redirecting visitors, and stores everything in PostgreSQL.](assets/basic-architecture.svg)

| Part | Job |
|---|---|
| Server | Validates URLs, creates short codes, and redirects visitors |
| PostgreSQL | Stores which code points to which URL, and when it expires |

## Creating a short URL

<img src="assets/create-flow.svg" width="640" alt="The server validates the request and inserts the code. If the alias is already taken, it returns 409.">

1. The client sends the long URL, with an optional alias and expiration date.
2. The server checks that the URL is valid.
3. It uses the alias as the code, or generates one.
4. It inserts the row. The database rejects a code that already exists:
   - **Alias:** return `409`, so the user can choose another.
   - **Generated code:** it matches someone's alias, so generate the next one and try again.
5. It returns the short URL.

The server doesn't check whether a code is free before inserting it. Two requests could both see it as free, so the **insert itself is the check**.

**The same long URL can have several short codes.** Two people may want different aliases or expiration dates for the same page.

## Following a short URL

![The server looks up the code, then returns 302 for an active link, 404 for an unknown one, or 410 for an expired one.](assets/redirect-flow.svg)

1. The browser requests the short URL.
2. The server finds the row by its code.
3. It checks the expiration date.
4. It returns `302`, `404`, or `410`.
5. On a `302`, the browser opens the long URL by itself.

Expiration is checked on every request, so a link stops working on time even if its row is still in the database. A cleanup job can delete old rows later.

## What this design doesn't solve yet

| Question | Deep dive |
|---|---|
| How is a short, unique code generated? | [1. Unique short codes](05-deep-dives.md#1-unique-short-codes) |
| How do redirects stay fast? | [2. Fast redirects](05-deep-dives.md#2-fast-redirects) |
| What changes at 1 billion URLs? | [3. Scaling](05-deep-dives.md#3-scaling) |
