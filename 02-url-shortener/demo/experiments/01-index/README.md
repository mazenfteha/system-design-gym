# Experiment 1: The Index

**Question:** with 1 million links, what does the index on `short_code` change?

![Without the index, PostgreSQL scans 10,306 pages in 42.97 ms and the app serves 56 requests per second. With it, PostgreSQL reads 4 pages in 0.07 ms and the app serves 1,554.](index-lookup.svg)

## Setup

- 1 million links in a separate `bench` database.
- k6 with 20 virtual users opening random links for 30 seconds.
- Each test ran twice, and the second run is reported. Both runs were close.
- **Only one change:** the primary key, which carries the index, was removed and then restored.
- k6, the app, and PostgreSQL shared one computer, so compare the two columns instead of trusting the exact numbers.

## Results

| | Without the index | With the index | Change |
|---|---|---|---|
| Requests per second | 56 | 1,554 | 28x more |
| p50 latency | 343.58 ms | 11.98 ms | 29x faster |
| p95 latency | 602.69 ms | 17.87 ms | 34x faster |
| p99 latency | 736.66 ms | 27.12 ms | 27x faster |
| Errors | 0% | 0% | |

One lookup on its own, from `EXPLAIN ANALYZE`:

| | Without the index | With the index |
|---|---|---|
| Method | Parallel scan with 3 processes | Index scan |
| Pages read (8 KB each) | 10,306 | 4 |
| Time in PostgreSQL | 42.97 ms | 0.07 ms |

## What we learned

- **The index lets PostgreSQL skip almost the whole table.** It reads 4 pages instead of 10,306.
- **Load makes a slow query much worse.** One scan takes 43 ms alone, but the typical request took 344 ms with 20 users, because they all compete for the same CPU and connections.
- **The index is cheap here.** It takes 21 MB and was built in 0.8 seconds.
- **We get it for free.** PostgreSQL creates an index for every primary key, so the rule that keeps codes unique also makes redirects fast.
- **The lookup is no longer the main cost.** It takes 0.07 ms on its own, while a typical request takes 12 ms.

## Files

- [without-index.json](without-index.json) and [with-index.json](with-index.json): k6 results
- [explain.sql](explain.sql), [remove-index.sql](remove-index.sql), and [restore-index.sql](restore-index.sql)
- [../seed.sql](../seed.sql) and [../redirect.js](../redirect.js): the data and the load test
