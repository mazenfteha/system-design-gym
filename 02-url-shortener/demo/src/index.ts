import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";
import { config } from "./config";
import { health } from "./routes/health";

const app = new OpenAPIHono();

app.route("/", health);

app.doc("/openapi.json", {
  openapi: "3.0.0",
  info: { title: "URL Shortener", version: "0.1.0" },
});
app.get("/docs", swaggerUI({ url: "/openapi.json" }));

export default {
  port: config.port,
  fetch: app.fetch,
};
