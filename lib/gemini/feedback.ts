import { z } from "zod";

import { generateContent } from "@/lib/gemini/client";
import { parseWithSchema } from "@/lib/utils/parseJson";
import {
  SESSION_FEEDBACK_PROMPT,
  type SessionFeedbackContext,
} from "@/prompts/feedback/v1";

export interface SessionFeedbackResult {
  strengths: string[];
  weaknesses: string[];
  plan: string[];
}

const FEEDBACK_RESULT_SCHEMA = z.object({
  strengths: z.array(z.string()).max(6).default([]),
  weaknesses: z.array(z.string()).max(6).default([]),
  plan: z.array(z.string()).max(8).default([]),
});

/**
 * Gemini session-level feedback (prod.md: Feedback — strengths, weaknesses,
 * concrete improvement plan per session). Retries once on invalid output.
 */
export async function writeSessionFeedback(
  ctx: SessionFeedbackContext,
): Promise<SessionFeedbackResult> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { text } = await generateContent({
      system: SESSION_FEEDBACK_PROMPT.system,
      prompt: SESSION_FEEDBACK_PROMPT.user(ctx),
      temperature: 0.2,
    });
    try {
      const parsed = parseWithSchema(text, FEEDBACK_RESULT_SCHEMA);
      return {
        strengths: parsed.strengths,
        weaknesses: parsed.weaknesses,
        plan: parsed.plan,
      };
    } catch {
      // Invalid output from the model: retry once (rules.md §3).
    }
  }
  return {
    strengths: [],
    weaknesses: ["Feedback could not be generated automatically."],
    plan: [],
  };
}
