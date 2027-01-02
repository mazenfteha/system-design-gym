import { pgSequence, pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Every generated short code comes from one number in this sequence.
// Starting at 1,000,000 makes the first codes 4 characters long.
export const shortCodeSeq = pgSequence("short_code_seq", {
  startWith: 1_000_000,
});

export const urls = pgTable("urls", {
  // Generated codes and custom aliases both live here, so one rule covers both.
  shortCode: text("short_code").primaryKey(),
  longUrl: text("long_url").notNull(),
  // Empty means the link never expires.
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
