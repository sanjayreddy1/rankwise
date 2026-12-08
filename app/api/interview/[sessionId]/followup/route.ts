import { NextRequest } from "next/server";

import { requireOwnedSession } from "@/lib/api/sessionAccess";
import { respondWithError } from "@/lib/api/respondWithError";
import { sseResponse, type SSEController } from "@/lib/api/sse";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { checkRateLimit } from "@/lib/utils/rateLimiter";
import { assertTransition, type SessionState } from "@/lib/session/machine";
import { chatCompletion, streamChatCompletion } from "@/lib/groq/client";
import { streamGroqText } from "@/lib/groq/stream";
import { FOLLOWUP_PROMPT } from "@/prompts/followup/v1";
import {
  setSessionQuestionsAndCursor,
  setSessionState,
} from "@/lib/db/queries";
import { toQuestions, type QuestionRecord } from "@/lib/db/types";
import { NotFoundError, RateLimitError, TypedError } from "@/lib/errors";
import { questionRecordSchema } from "@/schemas";

/** POST /api/interview/[sessionId]/followup
 *  Groq streams a follow-up question (SSE); persists it as the active question
 *  (rules.md §2: Groq runs fast multi-turn dialogue with follow-ups). */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(req);
    const { sessionId } = await context.params;
    const { session } = await requireOwnedSession(sessionId);

    const rate = checkRateLimit(`followup:${sessionId}`, 10, 60_000);
    if (!rate.ok)
      return respondWithError(new RateLimitError(rate.retryAfterMs ?? 60_000));
    assertTransition(session.state as SessionState, "ASKING");

    const questions = toQuestions(session);
    const cursor = session.cursor;
    const question = questions[cursor];
    if (!question) throw new NotFoundError("Question not found");

    const baseIdx = question.followupOf ?? cursor;
    const depthRemaining =
      session.followupDepth -
      questions.filter((q) => q.followupOf === baseIdx).length;
    if (depthRemaining <= 0) {
      throw new TypedError(
        "STATE_ERROR",
        "No follow-up depth remaining for this question",
        409,
      );
    }

    const groqMessages = [
      { role: "system" as const, content: FOLLOWUP_PROMPT.system },
      {
        role: "user" as const,
        content: FOLLOWUP_PROMPT.user({
          depthRemaining,
          question: question.text,
          answer: question.answer ?? "",
          topic: question.topic,
          role: question.role,
          level: question.level,
        }),
      },
    ];
    const groqOptions = {
      messages: groqMessages,
      model: process.env.GROQ_MODEL ?? "openai/gpt-oss-120b",
      temperature: 0.7,
      timeoutMs: 15_000,
    };

    return sseResponse(async (controller: SSEController) => {
      let accumulated = "";
      try {
        const res = await streamChatCompletion(groqOptions);
        for await (const delta of streamGroqText(res)) {
          accumulated += delta;
          controller.enqueue({ delta });
        }
      } catch {
        // Streaming failed: retry with a non-streaming call (rules.md: graceful fallback).
        try {
          const result = await chatCompletion(groqOptions);
          accumulated += result.text;
          controller.enqueue({ delta: result.text });
        } catch {
          controller.enqueue({
            error: "FOLLOWUP_UNAVAILABLE",
            message:
              "Could not generate a follow-up question. Please answer the current question.",
          });
          return;
        }
      }

      const trimmed = accumulated.trim();
      if (trimmed.length === 0) {
        controller.enqueue({
          error: "EMPTY_FOLLOWUP",
          message:
            "The follow-up question was empty. Please answer the current question.",
        });
        return;
      }

      // Persist the follow-up as the new active question (inserted after the base question).
      const newQuestion: QuestionRecord = {
        text: trimmed,
        role: question.role,
        level: question.level,
        topic: question.topic,
        difficulty: question.difficulty,
        tags: [],
        code: false,
        followups: [],
        followupOf: baseIdx,
      };
      const updated = [
        ...questions.slice(0, cursor + 1),
        newQuestion,
        ...questions.slice(cursor + 1),
      ];
      await setSessionQuestionsAndCursor(sessionId, updated, cursor + 1);
      await setSessionState(sessionId, "ASKING");
      controller.enqueue({
        done: true,
        question: questionRecordSchema.parse(newQuestion),
      });
    });
  } catch (err) {
    return respondWithError(err);
  }
}
