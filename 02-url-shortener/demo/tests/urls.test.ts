// These tests use the real database, so PostgreSQL must be running.
import { afterAll, expect, test } from "bun:test";
import { like } from "drizzle-orm";
import { app } from "../src/app";
import { db } from "../src/db/client";
import { urls } from "../src/db/schema";

const TEST_SITE = "https://shortener-test.example";

// Removes only the rows these tests created.
afterAll(async () => {
  await db.delete(urls).where(like(urls.longUrl, `${TEST_SITE}/%`));
});

function create(body: unknown) {
  return app.request("/urls", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function createCode(longUrl: string): Promise<string> {
  const res = await create({ long_url: longUrl });
  expect(res.status).toBe(201);
  const { short_url } = (await res.json()) as { short_url: string };
  const code = new URL(short_url).pathname.slice(1);
  expect(code).toMatch(/^[0-9a-zA-Z]+$/);
  return code;
}

test("a short link redirects to its long URL", async () => {
  const longUrl = `${TEST_SITE}/article?id=7`;
  const code = await createCode(longUrl);

  const res = await app.request(`/${code}`);
  expect(res.status).toBe(302);
  expect(res.headers.get("Location")).toBe(longUrl);
});

test("the same long URL can have several codes", async () => {
  const first = await createCode(`${TEST_SITE}/same`);
  const second = await createCode(`${TEST_SITE}/same`);
  expect(first).not.toBe(second);
});

test("50 links created at once all get different codes", async () => {
  const codes = await Promise.all(
    Array.from({ length: 50 }, (_, i) => createCode(`${TEST_SITE}/many/${i}`)),
  );
  expect(new Set(codes).size).toBe(50);
});

test("an unknown code returns 404", async () => {
  // Generated codes never contain a dash.
  const res = await app.request("/no-such-code");
  expect(res.status).toBe(404);
});

test.each([
  [{ long_url: "not a url" }],
  [{ long_url: "javascript:alert(1)" }],
  [{}],
])("%j returns 400", async (body) => {
  const res = await create(body);
  expect(res.status).toBe(400);
});
