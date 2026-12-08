import { NextRequest } from "next/server";

import { requireSession } from "@/lib/auth";
import { TypedError, NotFoundError, ValidationError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { respondWithError, respondWithJson } from "@/lib/api/respondWithError";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

/** GET /api/attend?code=X — user attends an interview by entering the
 *  code given by the interviewer (security.md: "interview only should be
 *  attend by user"). Creates the attend session; interview JD/resume are
 *  attached by the admin (attached at creation time). */
export async function GET(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const appSession = await requireSession();
    if (appSession.user.role !== "user") {
      throw new TypedError(
        "FORBIDDEN",
        "Only users may attend interviews",
        403,
      );
    }
    const code = req.nextUrl.searchParams.get("code");
    if (!code || code.trim().length === 0)
      throw new ValidationError("Missing interview code");
    const interview = await prisma.interview.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
    if (!interview) throw new NotFoundError("Interview not found");

    const session = await prisma.session.create({
      data: {
        userId: appSession.user.id,
        role: "attend",
        level: "mid",
        topic: "Attend Interview",
        difficulty: "medium",
        rounds: 3,
        followupDepth: 1,
        mode: "voice",
        state: "SETUP",
        interviewId: interview.id,
        jd: interview.jd,
        resume:
          (interview.candidates as Array<{ resume?: string }>)?.[0]?.resume ??
          interview.jd.slice(0, 80),
        questions: [],
        cursor: 0,
      },
    });

    return respondWithJson({
      sessionId: session.id,
      interviewId: interview.id,
    });
  } catch (err) {
    return respondWithError(err);
  }
}
