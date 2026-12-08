import { z } from "zod";

/** Parse a JSON string (tolerating ```json fences) and validate with Zod (rules.md). */
export function parseWithSchema<T>(raw: string, schema: z.ZodType<T>): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "");
  const parsed: unknown = JSON.parse(cleaned);
  return schema.parse(parsed);
}
