import { z } from "zod";

import { generateContent } from "@/lib/gemini/client";
import { parseWithSchema } from "@/lib/utils/parseJson";
import { clampScore } from "@/lib/eval/scoring";
import type { EvaluationRecord } from "@/lib/db/types";
import { RUBRIC_JUDGE_PROMPT, type JudgeContext } from "@/prompts/judge/v1";

const JUDGE_RESULT_SCHEMA = z.object({
  score: z.number().optional(),
  justification: z.string().optional(),
  rubricUsed: z.array(z.string()).optional(),
  strengths: z.array(z.string()).optional(),
  improvements: z.array(z.string()).optional(),
  star: z.string().optional(),
  sentiment: z.enum(["positive", "neutral", "negative"]).optional(),
  confidence: z.enum(["high", "medium", "low"]).optional(),
});

/**
 * Gemini rubric judge (rules.md §3, §5): score 0–10 + justification +
 * rubric criteria + strengths/improvements + STAR/sentiment/confidence.
 * Retries once on invalid output, then fails gracefully.
 */
export async function judgeAnswer(
  ctx: JudgeContext,
): Promise<EvaluationRecord> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { text } = await generateContent({
      system: RUBRIC_JUDGE_PROMPT.system,
      prompt: RUBRIC_JUDGE_PROMPT.user(ctx),
      temperature: 0.2,
    });
    try {
      const parsed = parseWithSchema(text, JUDGE_RESULT_SCHEMA);
      return {
        score: clampScore(parsed.score ?? 5),
        justification:
          parsed.justification ?? "The judge did not return a justification.",
        rubricUsed:
          parsed.rubricUsed && parsed.rubricUsed.length > 0
            ? parsed.rubricUsed
            : ctx.rubric,
        strengths: parsed.strengths ?? [],
        improvements: parsed.improvements ?? [],
        star: parsed.star,
        sentiment: parsed.sentiment,
        confidence: parsed.confidence,
      };
    } catch {
      // Invalid output from the model: retry once (rules.md §3).
    }
  }
  // Graceful fallback (rules.md §7): evaluation unavailable.
  return {
    score: 0,
    justification:
      "Evaluation unavailable — judge service failed. Please retry the question or answer again.",
    rubricUsed: ctx.rubric,
    strengths: [],
    improvements: [],
  };
}
