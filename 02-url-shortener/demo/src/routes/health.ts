import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { sql } from "drizzle-orm";
import { db } from "../db/client";

const HealthSchema = z
  .object({
    status: z.string().openapi({ example: "ok" }),
    database: z.string().openapi({ example: "connected" }),
  })
  .openapi("Health");

const healthRoute = createRoute({
  method: "get",
  path: "/health",
  tags: ["System"],
  summary: "Check the server and its database connection",
  responses: {
    200: {
      description: "The server can reach the database",
      content: { "application/json": { schema: HealthSchema } },
    },
    503: {
      description: "The database can't be reached",
      content: { "application/json": { schema: HealthSchema } },
    },
  },
});

export const health = new OpenAPIHono();

health.openapi(healthRoute, async (c) => {
  try {
    await db.execute(sql`select 1`);
    return c.json({ status: "ok", database: "connected" }, 200);
  } catch (error) {
    console.error("Health check failed:", error);
    return c.json({ status: "error", database: "unreachable" }, 503);
  }
});
