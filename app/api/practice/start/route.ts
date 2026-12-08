import { NextRequest } from "next/server";
import { z } from "zod";

import { requireSession } from "@/lib/auth";
import { RateLimitError, ValidationError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { checkRateLimit } from "@/lib/utils/rateLimiter";
import {
  respondWithError,
  respondWithJson,
  parseJsonBody,
} from "@/lib/api/respondWithError";
import { createSession, setSessionState } from "@/lib/db/queries";
import {
  generateQuestions,
  getBankFallbackQuestions,
} from "@/lib/gemini/generation";

export const dynamic = "force-dynamic";

/** POST /api/practice/start — user practice mode: ask JD + resume, generate
 *  interview questions (Gemini), create a practice session. */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const appSession = await requireSession();
    const body = await parseJsonBody<unknown>(req);
    const parsed = z
      .object({
        jd: z.string().trim().min(10).max(5000),
        resume: z.string().trim().min(10).max(20000),
      })
      .safeParse(body);
    if (!parsed.success) throw new ValidationError("Invalid practice payload");

    const rate = checkRateLimit(
      `practice-start:${appSession.user.id}`,
      10,
      60_000,
    );
    if (!rate.ok)
      return respondWithError(new RateLimitError(rate.retryAfterMs ?? 60_000));

    const genCtx = {
      count: 3,
      role: "fullstack",
      level: "mid",
      topic: parsed.data.jd.slice(0, 80),
      difficulty: "medium",
      alreadyAsked: [],
    };

    let questions;
    try {
      questions = await generateQuestions(genCtx);
    } catch {
      questions = getBankFallbackQuestions(genCtx);
    }

    const session = await createSession({
      userId: appSession.user.id,
      role: "fullstack",
      level: "mid",
      topic: "Practice Session",
      difficulty: "medium",
      rounds: questions.length,
      followupDepth: 1,
      mode: "voice",
      jd: parsed.data.jd,
      resume: parsed.data.resume,
      questions,
    });
    await setSessionState(session.id, "ASKING");

    return respondWithJson({ sessionId: session.id });
  } catch (err) {
    return respondWithError(err);
  }
}
