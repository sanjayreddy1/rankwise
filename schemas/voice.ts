import { z } from "zod";

/** Server-side parsing for the transcription route response (client validates via schemas/session). */
export const transcriptionOutputSchema = z.object({
  text: z.string().max(10000),
  metrics: z.object({
    durationSec: z.number().min(0).max(600),
    wordsPerMinute: z.number().min(0).max(500),
    pauses: z.number().int().min(0),
    fillerWords: z.array(z.string()).max(200),
    fillerRate: z.number().min(0).max(1),
  }),
});

export const voiceMetricsInputSchema = z
  .object({
    durationSec: z.number().optional(),
    wordsPerMinute: z.number().optional(),
    pauses: z.number().int().optional(),
    fillerWords: z.array(z.string()).optional(),
    fillerRate: z.number().optional(),
  })
  .strict();

export const wordSegmentSchema = z.object({
  word: z.string().min(1),
  start: z.number().optional(),
  end: z.number().optional(),
});
