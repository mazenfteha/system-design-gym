import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { config } from "../config";
import { isReserved } from "../lib/reserved";
import { createShortUrl, findLongUrl } from "../services/urls";

// Only web addresses are allowed, so links like "javascript:..." are rejected.
function isWebUrl(value: string): boolean {
  if (!URL.canParse(value)) return false;
  return ["http:", "https:"].includes(new URL(value).protocol);
}

const ErrorSchema = z
  .object({
    error: z.string().openapi({ example: "INVALID_REQUEST" }),
    message: z.string(),
  })
  .openapi("Error");

const createUrlRoute = createRoute({
  method: "post",
  path: "/urls",
  tags: ["URLs"],
  summary: "Create a short URL",
  request: {
    body: {
      required: true,
      content: {
        "application/json": {
          schema: z
            .object({
              long_url: z
                .string()
                .refine(isWebUrl, "long_url must be an http or https URL")
                .openapi({ example: "https://www.example.com/articles/1" }),
              custom_alias: z
                .string()
                .regex(
                  /^[0-9a-zA-Z_-]{3,30}$/,
                  "custom_alias must be 3-30 letters, numbers, dashes or underscores",
                )
                .refine((alias) => !isReserved(alias), "This alias is reserved")
                .optional()
                .openapi({ example: "my-event" }),
              expires_at: z
                .string()
                .datetime({
                  offset: true,
                  message: "expires_at must be an ISO date with a time zone",
                })
                .refine(
                  (date) => Date.parse(date) > Date.now(),
                  "expires_at must be in the future",
                )
                .optional()
                .openapi({ example: "2030-06-01T00:00:00Z" }),
            })
            .openapi("CreateUrl"),
        },
      },
    },
  },
  responses: {
    201: {
      description: "Created",
      content: {
        "application/json": {
          schema: z
            .object({
              short_url: z
                .string()
                .openapi({ example: "http://localhost:3000/4c92" }),
            })
            .openapi("ShortUrl"),
        },
      },
    },
    400: {
      description: "The long URL, alias, or date isn't valid",
      content: { "application/json": { schema: ErrorSchema } },
    },
    409: {
      description: "The alias is already taken",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});

const followUrlRoute = createRoute({
  method: "get",
  path: "/{short_code}",
  tags: ["URLs"],
  summary: "Follow a short URL",
  request: {
    params: z.object({
      short_code: z.string().openapi({ example: "4c92" }),
    }),
  },
  responses: {
    302: { description: "Redirects to the long URL" },
    404: {
      description: "Unknown code",
      content: { "application/json": { schema: ErrorSchema } },
    },
    410: {
      description: "The link has expired",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});

export const urlRoutes = new OpenAPIHono({
  // Runs when a request doesn't match its schema.
  defaultHook: (result, c) => {
    if (!result.success) {
      const message = result.error.issues[0]?.message ?? "Invalid request";
      return c.json({ error: "INVALID_REQUEST", message }, 400);
    }
  },
});

urlRoutes.openapi(createUrlRoute, async (c) => {
  const { long_url, custom_alias, expires_at } = c.req.valid("json");
  const shortCode = await createShortUrl({
    longUrl: long_url,
    customAlias: custom_alias,
    expiresAt: expires_at ? new Date(expires_at) : undefined,
  });
  if (shortCode === null) {
    return c.json(
      { error: "ALIAS_TAKEN", message: "This alias is already taken" },
      409,
    );
  }
  return c.json({ short_url: `${config.baseUrl}/${shortCode}` }, 201);
});

urlRoutes.openapi(followUrlRoute, async (c) => {
  const { short_code } = c.req.valid("param");
  const found = await findLongUrl(short_code);
  if (found.status === "not_found") {
    return c.json(
      { error: "NOT_FOUND", message: "This short URL doesn't exist" },
      404,
    );
  }
  if (found.status === "expired") {
    return c.json(
      { error: "EXPIRED", message: "This short URL has expired" },
      410,
    );
  }
  return c.redirect(found.longUrl, 302);
});
