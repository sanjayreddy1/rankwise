import { NextRequest } from "next/server";

import { requireOwnedSession } from "@/lib/api/sessionAccess";
import {
  respondWithError,
  respondWithJson,
  parseJsonBody,
} from "@/lib/api/respondWithError";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { checkRateLimit } from "@/lib/utils/rateLimiter";
import { assertTransition, type SessionState } from "@/lib/session/machine";
import { judgeAnswer } from "@/lib/gemini/judging";
import { getRubric } from "@/lib/eval/rubrics";
import {
  asInputJson,
  createAnswerEval,
  createTranscript,
  setSessionQuestionsAndCursor,
  setSessionState,
} from "@/lib/db/queries";
import { questionAt, toQuestions } from "@/lib/db/types";
import { NotFoundError, RateLimitError, ValidationError } from "@/lib/errors";
import { answerSchema } from "@/schemas";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(req);
    const { sessionId } = await context.params;
    const { session, userId } = await requireOwnedSession(sessionId);

    const rate = checkRateLimit(`answer:${sessionId}`, 40, 60_000);
    if (!rate.ok)
      return respondWithError(new RateLimitError(rate.retryAfterMs ?? 60_000));

    const body = await parseJsonBody<unknown>(req);
    const parsed = answerSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError("Invalid answer payload");
    const { text, metrics } = parsed.data;

    const questions = toQuestions(session);
    const question = questionAt(session, session.cursor);
    if (!question) throw new NotFoundError("Question not found");
    assertTransition(session.state as SessionState, "EVALUATING");

    // Persist the answer on the active question.
    const updated = [...questions];
    updated[session.cursor] = { ...question, answer: text };
    await setSessionQuestionsAndCursor(sessionId, updated, session.cursor);

    // Voice metrics + transcript (raw audio is deleted after transcription).
    if (metrics) {
      await createTranscript({
        sessionId,
        userId,
        text,
        metrics: asInputJson(metrics),
      });
    }

    // Gemini rubric judge (rules.md §3, §5): 0–10 + justification + criteria + strengths/improvements.
    const rubric = getRubric(question.difficulty).map((c) => c.id);
    const evalRecord = await judgeAnswer({
      question: question.text,
      answer: text,
      role: question.role,
      level: question.level,
      topic: question.topic,
      difficulty: question.difficulty,
      rubric,
      answerWasCode: question.code,
    });

    await createAnswerEval({
      sessionId,
      questionIdx: session.cursor,
      questionText: question.text,
      answerText: text,
      eval: evalRecord,
      metrics: asInputJson(metrics),
    });

    // Machine: EVALUATING → FOLLOWUP (if depth remains) or NEXT (rules.md §4).
    const baseIdx = question.followupOf ?? session.cursor;
    const followupCount = questions.filter(
      (q) => q.followupOf === baseIdx,
    ).length;
    const nextState =
      followupCount < session.followupDepth ? "FOLLOWUP" : "NEXT";
    await setSessionState(sessionId, nextState);

    return respondWithJson({
      eval: evalRecord,
      followup: nextState === "FOLLOWUP",
      question: { ...question, answer: text },
    });
  } catch (err) {
    return respondWithError(err);
  }
}
