import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { nextId } from "../db/counter";
import { urls } from "../db/schema";
import { toBase62 } from "../lib/base62";
import { isReserved } from "../lib/reserved";

type NewUrl = {
  longUrl: string;
  customAlias?: string;
  expiresAt?: Date;
};

type FoundUrl =
  | { status: "active"; longUrl: string }
  | { status: "expired" }
  | { status: "not_found" };

// Saves the long URL and returns its short code, or null if the alias is taken.
export async function createShortUrl({
  longUrl,
  customAlias,
  expiresAt,
}: NewUrl): Promise<string | null> {
  // An alias gets one try, because the user asked for that exact code.
  if (customAlias) {
    const saved = await insertIfFree(customAlias, longUrl, expiresAt);
    return saved ? customAlias : null;
  }

  // A generated code can be replaced, so keep going until one is free.
  while (true) {
    const shortCode = toBase62(await nextId());
    if (isReserved(shortCode)) continue;
    if (await insertIfFree(shortCode, longUrl, expiresAt)) return shortCode;
  }
}

// Inserts the row, and returns false if the code already exists.
// The insert is the check, so two requests can't both take the same code.
async function insertIfFree(
  shortCode: string,
  longUrl: string,
  expiresAt?: Date,
): Promise<boolean> {
  const inserted = await db
    .insert(urls)
    .values({ shortCode, longUrl, expiresAt })
    .onConflictDoNothing({ target: urls.shortCode })
    .returning({ shortCode: urls.shortCode });
  return inserted.length === 1;
}

// Finds a code and says whether its link is active, expired, or unknown.
export async function findLongUrl(shortCode: string): Promise<FoundUrl> {
  // query the database for the short code
  const urlEntries = await db.select().from(urls).where(eq(urls.shortCode, shortCode)).limit(1);
  const urlEntry = urlEntries[0];

  if (!urlEntry) {
    return { status: "not_found" };
  }

  // no date means the link never expires
  if (urlEntry.expiresAt && urlEntry.expiresAt <= new Date()) {
    return { status: "expired" };
  }

  return { status: "active", longUrl: urlEntry.longUrl };
}
