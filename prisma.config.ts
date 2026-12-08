import { readFileSync } from "node:fs";
import { defineConfig } from "prisma/config";

function fromDotenv(key: string): string | undefined {
  try {
    for (const line of readFileSync(".env", "utf8").split("\n")) {
      const trimmed = line.trim();
      if (trimmed.startsWith(`${key}=`)) {
        return trimmed
          .slice(key.length + 1)
          .trim()
          .replace(/^["']|["']$/g, "");
      }
    }
  } catch {
    // .env not present — fall through to the default URL.
  }
  return undefined;
}

/** Prisma 7: connection URL lives here (not in schema.prisma). */
const url =
  process.env.DATABASE_URL ??
  fromDotenv("DATABASE_URL") ??
  "postgresql://postgres:change-me@localhost:5432/interview_coach";

export default defineConfig({ datasource: { url } });
