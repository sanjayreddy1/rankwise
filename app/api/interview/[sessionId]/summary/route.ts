import { NextRequest } from "next/server";

import { respondWithError, respondWithJson } from "@/lib/api/respondWithError";
import { getSessionWithEvals } from "@/lib/db/queries";
import { toQuestions } from "@/lib/db/types";
import { asStringArray } from "@/lib/db/analytics";

/** GET /api/interview/[sessionId]/summary — session meta, questions + evals for the feedback page. */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
): Promise<Response> {
  try {
    const { sessionId } = await context.params;
    const session = await getSessionWithEvals(sessionId);
    const questions = toQuestions(session);
    const evals = session.evals;
    return respondWithJson({
      sessionId: session.id,
      state: session.state,
      role: session.role,
      topic: session.topic,
      level: session.level,
      difficulty: session.difficulty,
      mode: session.mode,
      rounds: session.rounds,
      followupDepth: session.followupDepth,
      questions: questions.map((q) => ({
        text: q.text,
        code: q.code,
        followups: q.followups,
        codeResult: q.codeResult ?? null,
      })),
      evals: evals.map((e) => ({
        questionText: e.questionText,
        answerText: e.answerText,
        score: e.score,
        justification: e.justification,
        rubricUsed: asStringArray(e.rubricUsed),
        strengths: asStringArray(e.strengths),
        improvements: asStringArray(e.improvements),
        star: e.star,
        sentiment: e.sentiment,
        confidence: e.confidence,
      })),
    });
  } catch (err) {
    return respondWithError(err);
  }
}
