const port = Number(process.env.PORT ?? 3000);

// The defaults match docker-compose.yml, so the demo runs without a .env file.
export const config = {
  port,
  // The address that short links start with.
  baseUrl: process.env.BASE_URL ?? `http://localhost:${port}`,
  databaseUrl:
    process.env.DATABASE_URL ??
    "postgres://shortener:shortener@127.0.0.1:5433/shortener",
};
