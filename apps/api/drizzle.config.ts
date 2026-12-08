import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  dbCredentials: {
    // drizzle-kit only; the app itself reads DATABASE_URL at runtime.
    // Never put a real URL here — pass it via the environment when running
    // `drizzle-kit generate` / `drizzle-kit migrate`.
    url: process.env.DATABASE_URL ?? "postgres://domibox:domibox@localhost:5432/domibox",
  },
});
