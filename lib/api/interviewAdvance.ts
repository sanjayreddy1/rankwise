import { NextRequest } from "next/server";

import { requireOwnedSession } from "@/lib/api/sessionAccess";
import { respondWithError, respondWithJson } from "@/lib/api/respondWithError";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { checkRateLimit } from "@/lib/utils/rateLimiter";
import { RateLimitError, TypedError } from "@/lib/errors";
import { advanceSessionToNextQuestion } from "@/lib/db/queries";
import { questionRecordSchema } from "@/schemas";

/** POST /api/interview/[sessionId]/next|skip — advance to the next question or DONE.
 *  Machine: ASKING/NEXT → ASKING (question) or DONE (no more). */
export async function advanceToNextQuestion(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(req);
    const { sessionId } = await context.params;
    const { session } = await requireOwnedSession(sessionId);

    const rate = checkRateLimit(`next:${sessionId}`, 30, 60_000);
    if (!rate.ok)
      return respondWithError(new RateLimitError(rate.retryAfterMs ?? 60_000));

    if (session.state !== "ASKING" && session.state !== "NEXT") {
      throw new TypedError(
        "STATE_ERROR",
        `Cannot advance from ${session.state}`,
        409,
      );
    }

    const { question } = await advanceSessionToNextQuestion(session);
    if (question) {
      return respondWithJson({
        question: questionRecordSchema.parse(question),
      });
    }
    return respondWithJson({ done: true });
  } catch (err) {
    return respondWithError(err);
  }
}
