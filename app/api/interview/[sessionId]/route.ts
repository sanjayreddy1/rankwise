import { NextRequest } from "next/server";

import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/db/queries";
import { toQuestions } from "@/lib/db/types";
import { respondWithError, respondWithJson } from "@/lib/api/respondWithError";
import { questionRecordSchema } from "@/schemas";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
): Promise<Response> {
  try {
    const { sessionId } = await context.params;
    const session = await requireSession(sessionId);
    const questions = toQuestions(session);
    const question = questions[session.cursor];
    // Attend sessions: JD + resume attached by the admin (security.md).
    const interview = session.interviewId
      ? await prisma.interview.findUnique({
          where: { id: session.interviewId },
          select: { jd: true, candidates: true },
        })
      : null;
    const interviewJd = interview?.jd ?? session.jd ?? null;
    const interviewResume =
      (interview?.candidates as Array<{ resume?: string }> | null)?.[0]
        ?.resume ??
      session.resume ??
      null;
    return respondWithJson({
      sessionId: session.id,
      state: session.state,
      mode: session.mode,
      cursor: session.cursor,
      question: question ? questionRecordSchema.parse(question) : null,
      questionCount: questions.length,
      jd: interviewJd,
      resume: interviewResume,
    });
  } catch (err) {
    return respondWithError(err);
  }
}
