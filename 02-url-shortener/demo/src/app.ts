import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";
import { health } from "./routes/health";
import { urlRoutes } from "./routes/urls";

export const app = new OpenAPIHono();

app.route("/", health);

app.doc("/openapi.json", {
  openapi: "3.0.0",
  info: { title: "URL Shortener", version: "0.2.0" },
});
app.get("/docs", swaggerUI({ url: "/openapi.json" }));

// Last, because /{short_code} matches any one-word path, including /docs.
app.route("/", urlRoutes);
