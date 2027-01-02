import { sql } from "drizzle-orm";
import { db } from "./client";

// Returns a number that no other request will ever get.
// A Redis counter can replace this later without changing its callers.
export async function nextId(): Promise<number> {
  const rows = await db.execute<{ id: string }>(
    sql`select nextval('short_code_seq') as id`,
  );
  return Number(rows[0]!.id);
}
