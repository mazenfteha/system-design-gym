import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { nextId } from "../db/counter";
import { urls } from "../db/schema";
import { toBase62 } from "../lib/base62";

// Saves the long URL under a new short code, and returns that code.
export async function createShortUrl(longUrl: string): Promise<string> {

  // get the next id from the counter
  const id = await nextId();

  // convert the id to base62
  const shortCode = toBase62(id);

  // insert the new url into the database
  await db.insert(urls).values({ shortCode, longUrl });

  return shortCode;
}

// Returns the long URL for a code, or null if the code doesn't exist.
export async function findLongUrl(shortCode: string): Promise<string | null> {
  // query the database for the short code
  const urlEntries = await db.select().from(urls).where(eq(urls.shortCode, shortCode)).limit(1);
  const urlEntry = urlEntries[0];

  // if found, return the long URL, otherwise return null
  if (urlEntry) {
    return urlEntry.longUrl;
  } else {
    return null;
  }
}
