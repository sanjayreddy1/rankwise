import { NextRequest } from "next/server";

import { requireOwnedSession } from "@/lib/api/sessionAccess";
import { respondWithError, respondWithJson } from "@/lib/api/respondWithError";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { checkRateLimit } from "@/lib/utils/rateLimiter";
import { assertTransition, type SessionState } from "@/lib/session/machine";
import { setSessionState } from "@/lib/db/queries";
import { RateLimitError } from "@/lib/errors";

/** POST /api/interview/[sessionId]/listen — ASKING → LISTENING (voice mode: user speaking). */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(req);
    const { sessionId } = await context.params;
    const { session } = await requireOwnedSession(sessionId);
    const rate = checkRateLimit(`listen:${sessionId}`, 10, 60_000);
    if (!rate.ok)
      return respondWithError(new RateLimitError(rate.retryAfterMs ?? 60_000));
    assertTransition(session.state as SessionState, "LISTENING");
    await setSessionState(sessionId, "LISTENING");
    return respondWithJson({ ok: true, state: "LISTENING" });
  } catch (err) {
    return respondWithError(err);
  }
}
