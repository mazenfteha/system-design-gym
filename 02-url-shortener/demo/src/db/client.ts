import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { config } from "../config";

const client = postgres(config.databaseUrl, {
  max: 10, // connections in the pool
  connect_timeout: 5, // seconds
});

export const db = drizzle({ client });
