import os

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

# `with pool.connection() as conn:` is one transaction. Leaving the block
# commits; an exception leaving the block rolls back.
pool = ConnectionPool(
    os.environ["DATABASE_URL"],
    min_size=1,
    max_size=20,
    open=False,  # opened when the app starts, see main.py
    kwargs={"row_factory": dict_row},
)
