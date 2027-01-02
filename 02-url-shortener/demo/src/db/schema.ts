import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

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
