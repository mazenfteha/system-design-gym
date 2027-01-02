CREATE TABLE "urls" (
	"short_code" text PRIMARY KEY NOT NULL,
	"long_url" text NOT NULL,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
