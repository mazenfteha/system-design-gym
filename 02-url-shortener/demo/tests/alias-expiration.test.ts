// These tests use the real database, so PostgreSQL must be running.
import { afterAll, expect, test } from "bun:test";
import { eq, like } from "drizzle-orm";
import { app } from "../src/app";
import { db } from "../src/db/client";
import { nextId } from "../src/db/counter";
import { urls } from "../src/db/schema";
import { toBase62 } from "../src/lib/base62";

const TEST_SITE = "https://alias-test.example";

// Removes only the rows these tests created.
afterAll(async () => {
  await db.delete(urls).where(like(urls.longUrl, `${TEST_SITE}/%`));
});

const newAlias = () => `test-${crypto.randomUUID().slice(0, 8)}`;

function create(body: object) {
  return app.request("/urls", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ long_url: `${TEST_SITE}/page`, ...body }),
  });
}

async function codeFrom(res: Response): Promise<string> {
  const { short_url } = (await res.json()) as { short_url: string };
  return new URL(short_url).pathname.slice(1);
}

test("an alias becomes the short code", async () => {
  const alias = newAlias();
  const res = await create({ custom_alias: alias });
  expect(res.status).toBe(201);
  expect(await codeFrom(res)).toBe(alias);
  expect((await app.request(`/${alias}`)).status).toBe(302);
});

test("50 requests for one alias: one 201 and 49 409", async () => {
  const alias = newAlias();
  const responses = await Promise.all(
    Array.from({ length: 50 }, () => create({ custom_alias: alias })),
  );
  const statuses = responses.map((res) => res.status);
  expect(statuses.filter((status) => status === 201)).toHaveLength(1);
  expect(statuses.filter((status) => status === 409)).toHaveLength(49);
});

test("a generated code skips one that is already an alias", async () => {
  // Take the code that the next generated link would get.
  const takenCode = toBase62((await nextId()) + 1);
  expect((await create({ custom_alias: takenCode })).status).toBe(201);

  const res = await create({});
  expect(res.status).toBe(201);
  expect(await codeFrom(res)).not.toBe(takenCode);
});

test.each([["ab"], ["has space"], ["a/b"], ["urls"], ["docs"]])(
  "alias %j returns 400",
  async (alias) => {
    expect((await create({ custom_alias: alias })).status).toBe(400);
  },
);

test("the expiration date is saved, and the link works until then", async () => {
  const alias = newAlias();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  const res = await create({
    custom_alias: alias,
    expires_at: expiresAt.toISOString(),
  });
  expect(res.status).toBe(201);

  const rows = await db.select().from(urls).where(eq(urls.shortCode, alias));
  expect(rows[0]?.expiresAt).toEqual(expiresAt);
  expect((await app.request(`/${alias}`)).status).toBe(302);
});

test("an expired link returns 410", async () => {
  // The API rejects past dates, so this row goes straight into the database.
  const alias = newAlias();
  await db.insert(urls).values({
    shortCode: alias,
    longUrl: `${TEST_SITE}/old`,
    expiresAt: new Date(Date.now() - 1000),
  });
  expect((await app.request(`/${alias}`)).status).toBe(410);
});

test.each([["2020-01-01T00:00:00Z"], ["2099-01-01"], ["tomorrow"]])(
  "expiration date %j returns 400",
  async (date) => {
    expect((await create({ expires_at: date })).status).toBe(400);
  },
);
