import { z } from "zod";

export const codeRunSchema = z.object({
  sessionId: z.string().min(1).max(255),
  language: z.enum(["node", "python"]),
  code: z.string().min(1).max(20000),
  tests: z.string().min(1).max(20000),
});
