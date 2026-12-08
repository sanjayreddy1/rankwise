import { z } from "zod";

export const evaluationSchema = z.object({
  score: z.number().int().min(0).max(10),
  justification: z.string().min(1).max(600),
  rubricUsed: z.array(z.string()).max(8),
  strengths: z.array(z.string()).max(8),
  improvements: z.array(z.string()).max(8),
  star: z.string().optional(),
  sentiment: z.string().optional(),
  confidence: z.string().optional(),
});

export type EvaluationSchema = z.infer<typeof evaluationSchema>;

export const rubricUsedSchema = z.array(z.string()).max(8);
