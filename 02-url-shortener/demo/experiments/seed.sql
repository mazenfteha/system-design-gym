-- Fills the bench database with 1 million links.
-- The codes are the numbers 1,000,000 to 1,999,999 in base62, like the app makes.
\set ON_ERROR_STOP on

-- Stop if this is run on the wrong database, because the next step empties the table.
SELECT current_database() = 'bench' AS is_bench \gset
\if :is_bench
\else
  \echo 'Wrong database: run this on bench only.'
  \quit
\endif

TRUNCATE urls;

WITH alphabet AS (
  SELECT '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ' AS a
)
INSERT INTO urls (short_code, long_url)
SELECT
  substr(a, n / 238328 % 62 + 1, 1) ||  -- 62 * 62 * 62
  substr(a, n / 3844 % 62 + 1, 1) ||    -- 62 * 62
  substr(a, n / 62 % 62 + 1, 1) ||
  substr(a, n % 62 + 1, 1),
  'https://www.example.com/articles/' || n
FROM alphabet, generate_series(1000000, 1999999) AS n;

-- The next generated link continues after the seeded ones.
SELECT setval('short_code_seq', 1999999);

-- Gives the query planner fresh statistics.
VACUUM ANALYZE urls;

SELECT
  count(*) AS links,
  pg_size_pretty(pg_table_size('urls')) AS table_size
FROM urls;
