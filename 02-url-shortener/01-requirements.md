# URL Shortener: Requirements

## Problem

Long URLs are hard to share, read, and type. This service turns a long URL into a short one, and sends anyone who opens the short one to the original page.

```text
https://www.example.com/articles/2027/some-very-long-title  →  https://short.ly/15FTGg
```

## Functional requirements

1. A user can submit a long URL and get a short one.
2. A user can choose a custom alias, such as `short.ly/my-event`. This is optional.
3. A user can set an expiration date. This is optional.
4. Anyone who opens a short URL is redirected to the long URL.

**Out of scope:** user accounts, click analytics, and detecting spam or malicious links.

## Non-functional requirements

| Requirement | Target | Why it matters |
|---|---|---|
| Unique codes | One short code never points to two URLs | Otherwise, people land on the wrong page |
| Fast redirects | Under 100 ms | The redirect is an extra stop before the page people want |
| High availability | 99.99%, or about 53 minutes of downtime a year | When the service is down, every link ever shared is broken |
| Scale | 1 billion URLs and 100 million daily users | |

**Availability matters more than consistency.** A new link that takes a moment to work everywhere is acceptable. Links that stop working aren't.

## What the numbers tell us

People click links far more often than they create them. Assume about 1,000 clicks for every new link, and one click per user per day:

| | Per day | Average per second |
|---|---|---|
| Redirects (reads) | 100 million | About 1,160 |
| New links (writes) | 100,000 | About 1 |

Peaks will be several times higher, but the shape stays the same: **this is a read-heavy system.** The design effort goes into fast reads, while writes mostly need to be correct.
