-- Restoring the primary key builds its index again.
\timing on
ALTER TABLE urls ADD PRIMARY KEY (short_code);
\timing off
\d urls
SELECT pg_size_pretty(pg_relation_size('urls_pkey')) AS index_size;
