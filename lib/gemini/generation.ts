import { z } from "zod";

import { filterAlreadyAsked, QUESTION_BANK } from "@/lib/data/questionBank";
import { generateContent } from "@/lib/gemini/client";
import { chatCompletion } from "@/lib/groq/client";
import { TypedError } from "@/lib/errors";
import type { QuestionRecord } from "@/lib/db/types";
import type { QuestionGenerationContext } from "@/prompts/questions/v1";
import { QUESTION_GENERATION_PROMPT } from "@/prompts/questions/v1";
import { parseWithSchema } from "@/lib/utils/parseJson";

const QUESTION_SCHEMA = z.object({
  text: z.string().min(1).max(500),
  code: z.boolean().default(false),
  tags: z.array(z.string()).max(4).default([]),
});

const RAW_SCHEMA = z.object({
  questions: z.array(QUESTION_SCHEMA).min(1),
});

/**
 * Fallback questions drawn from the curated question bank when LLMs are
 * unreachable, rate-limited, or misconfigured.
 */
export function getBankFallbackQuestions(
  ctx: QuestionGenerationContext,
): QuestionRecord[] {
  const normRole = (ctx.role ?? "").toLowerCase();
  const matchingRole = QUESTION_BANK.filter(
    (q) => q.role.toLowerCase() === normRole || normRole.includes(q.role.toLowerCase()),
  );
  const pool = matchingRole.length > 0 ? matchingRole : QUESTION_BANK;
  const filtered = pool.filter(
    (q) => filterAlreadyAsked([q.text], ctx.alreadyAsked).length > 0,
  );
  const candidates = filtered.length > 0 ? filtered : pool;
  const needed = Math.max(1, ctx.count || 3);
  const picked = candidates.slice(0, needed);

  return picked.map((q) => ({
    text: q.text,
    role: ctx.role,
    level: ctx.level,
    topic: q.topic || ctx.topic,
    difficulty: q.difficulty || ctx.difficulty,
    tags: q.tags || [],
    code: q.code ?? false,
    language: q.code ? "node" : undefined,
    followups: [],
  }));
}

/**
 * Gemini question generation with dedupe against the session's asked
 * questions (rules.md §2: role-aware; RAG over a curated bank avoids repeats).
 */
export async function generateQuestions(
  ctx: QuestionGenerationContext,
): Promise<QuestionRecord[]> {
  // 1. Primary: Attempt Google Gemini
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const { text } = await generateContent({
        system: QUESTION_GENERATION_PROMPT.system,
        prompt: QUESTION_GENERATION_PROMPT.user(ctx),
        temperature: 0.7,
      });
      const parsed = parseWithSchema(text, RAW_SCHEMA);
      const kept = parsed.questions.filter(
        (q) => filterAlreadyAsked([q.text], ctx.alreadyAsked).length > 0,
      );
      const records: QuestionRecord[] = kept.map((q) => ({
        text: q.text,
        role: ctx.role,
        level: ctx.level,
        topic: ctx.topic,
        difficulty: ctx.difficulty,
        tags: q.tags,
        code: q.code,
        language: q.code ? "node" : undefined,
        followups: [],
      }));
      if (records.length > 0) return records;
    } catch {
      // Retry once before falling back
    }
  }

  // 2. Secondary: Attempt Groq if configured
  if (process.env.GROQ_API_KEY) {
    try {
      const groqRes = await chatCompletion({
        messages: [
          { role: "system", content: QUESTION_GENERATION_PROMPT.system },
          { role: "user", content: QUESTION_GENERATION_PROMPT.user(ctx) },
        ],
        temperature: 0.7,
      });
      const parsed = parseWithSchema(groqRes.text, RAW_SCHEMA);
      const kept = parsed.questions.filter(
        (q) => filterAlreadyAsked([q.text], ctx.alreadyAsked).length > 0,
      );
      const records: QuestionRecord[] = kept.map((q) => ({
        text: q.text,
        role: ctx.role,
        level: ctx.level,
        topic: ctx.topic,
        difficulty: ctx.difficulty,
        tags: q.tags,
        code: q.code,
        language: q.code ? "node" : undefined,
        followups: [],
      }));
      if (records.length > 0) return records;
    } catch {
      // Groq failed
    }
  }

  throw new TypedError(
    "LLM_ERROR",
    "Failed to generate interview questions",
    502,
  );
}
