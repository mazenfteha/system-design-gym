-- Removing the primary key also removes its index.
ALTER TABLE urls DROP CONSTRAINT urls_pkey;
\d urls
