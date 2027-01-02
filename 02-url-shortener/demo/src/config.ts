// The defaults match docker-compose.yml, so the demo runs without a .env file.
export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl:
    process.env.DATABASE_URL ??
    "postgres://shortener:shortener@127.0.0.1:5433/shortener",
};
