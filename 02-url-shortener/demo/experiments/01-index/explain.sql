-- The same lookup the app makes. 6idy is link number 1,500,000, halfway through the table.
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM urls WHERE short_code = '6idy' LIMIT 1;
