# URL Shortener: Deep Dives

## 1. Unique short codes

A code must be unique, short, and cheap to generate.

| Option | How it works | Problem |
|---|---|---|
| Start of the long URL | Keep the first few characters | Every page on the same site gets the same code |
| Hash | Hash the URL and keep the first characters | Different URLs can get the same code, so every insert may need a retry |
| **Counter + base62** | Take the next number and write it in base62 | Every server must share one counter |

**We use a counter.** Each number is used once, so generated codes never collide with each other.

### Base62

Base62 writes a number using `0-9`, `a-z`, and `A-Z`. With 62 symbols per character instead of 10, codes stay short:

| Number | Code |
|---|---|
| 125 | `21` |
| 1,000,000 | `4c92` |
| 1,000,000,000 | `15FTGg` |

Six characters are enough for about 56.8 billion codes.

### Why not a hash?

Shortening a hash makes collisions likely. With 1 billion URLs and 6-character codes, we'd expect millions of collisions. Even with 8 characters, we'd expect about 2,300. A hash can still work if each insert checks for a collision and retries, but the counter avoids the problem.

### The trade-off: codes are predictable

If `15FTGg` exists, `15FTGh` probably does too, so anyone can walk through the links. **A short URL isn't a secret.** If that becomes a problem, the number can be scrambled with a reversible function before encoding, which keeps it unique.

## 2. Fast redirects

| Step | What it does | Cost |
|---|---|---|
| **Index** | Finds a code without scanning the whole table | None: `short_code` is already the primary key |
| **Cache** | Keeps popular links in memory, so most clicks never reach the database | Another system to run, and data that can become outdated |
| CDN | Redirects from a location near the visitor | Harder to remove a link, and clicks no longer reach our server |

**We use the index and a Redis cache.** A few popular links get most of the clicks, which is where a cache helps most. A CDN can wait until visitors far from our servers need faster redirects.

![On a cache hit, the read service answers without the database. On a miss, it reads PostgreSQL, saves the link in the cache, and redirects.](assets/cached-redirect.svg)

**Cached links must still expire.** Each cached entry lasts for a fixed time, such as 24 hours, or until the link expires, whichever comes first.

**If the cache goes down,** redirects still work from the database, only slower.

## 3. Scaling

### Is the database big enough?

Allow 500 bytes per link, which is generous:

```text
1 billion links × 500 bytes = 500 GB
```

That fits on one PostgreSQL server, and about one new link per second is very little work. **We don't need sharding.**

### Separate reads from writes

![Creators and visitors enter through an API gateway. The write service uses a Redis counter and the PostgreSQL primary. The read service checks the Redis cache first, then a PostgreSQL replica.](assets/scaled-architecture.svg)

Redirects are about 1,000 times more common than new links. With separate services, we can add read servers without touching the write side, and a problem in one doesn't stop the other.

### Share the counter

With several write servers, each one needs numbers that no other server will use. A Redis counter works, because its increment is atomic: two servers can never get the same answer.

To avoid calling Redis for every link, each server reserves **1,000 numbers at a time**:

<img src="assets/counter-batching.svg" width="640" alt="Write service A reserves 1 to 1000, B reserves 1001 to 2000, and A later reserves 2001 to 3000.">

If a server crashes, the rest of its batch is lost. That's fine, because codes must be unique but don't have to be consecutive.

**Do we need Redis for this?** Not at first. A PostgreSQL sequence is also a shared, atomic counter, and it easily handles one link per second. Redis becomes useful when a single database no longer handles every write.

### When something fails

| Failure | What happens |
|---|---|
| A server goes down | The gateway sends traffic to the others |
| The cache goes down | Redirects read from the database |
| The primary database goes down | Redirects keep working from the replica. New links fail until the replica is promoted. |
| The Redis counter goes down | Servers use up their current batch. A standby takes over. |
| The standby counter is slightly behind | It can hand out numbers **that were already used**. The primary key rejects the duplicates, and the server requests a new batch. |

Two details matter here:

- **The replica can be slightly behind.** A link opened right after it's created may not be there yet, so the read service checks the primary before returning `404`.
- **The counter and the cache are separate Redis instances.** A cache deletes old data when memory is full, and the counter must never be deleted.

## The order to add things

| Step | Add it when |
|---|---|
| One server and PostgreSQL | At the start |
| Redis cache | Redirects are too slow, or the database is too busy |
| Replica | The database can't be a single point of failure |
| Separate read and write services | Reads and writes need different numbers of servers |
| Redis counter with batches | One database no longer handles every write |
| CDN | Visitors are far from our servers |
