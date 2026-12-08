import { NextRequest } from "next/server";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { createSession, setSessionState } from "@/lib/db/queries";
import { generateQuestions } from "@/lib/gemini/generation";
import { assertTransition } from "@/lib/session/machine";
import {
  respondWithError,
  respondWithJson,
  parseJsonBody,
} from "@/lib/api/respondWithError";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { ValidationError } from "@/lib/errors";
import { questionRecordSchema, setupSchema, type SetupSchema } from "@/schemas";

export const dynamic = "force-dynamic";

/** POST /api/sessions — create a new interview session (setup):
 *  Gemini generates role-aware questions; session enters ASKING. */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const appSession = await requireSession();
    const body = await parseJsonBody<SetupSchema>(req);
    const parsed = setupSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError("Invalid setup payload");

    const questions = await generateQuestions({
      count: parsed.data.rounds,
      role: parsed.data.role,
      level: parsed.data.level,
      topic: parsed.data.topic,
      difficulty: parsed.data.difficulty,
      alreadyAsked: [],
    });

    assertTransition("SETUP", "ASKING");
    const session = await createSession({
      userId: appSession.user.id,
      role: parsed.data.role,
      level: parsed.data.level,
      topic: parsed.data.topic,
      difficulty: parsed.data.difficulty,
      rounds: parsed.data.rounds,
      followupDepth: parsed.data.followupDepth,
      mode: parsed.data.mode,
      resume: parsed.data.resume,
      questions,
    });
    await setSessionState(session.id, "ASKING");

    return respondWithJson({
      sessionId: session.id,
      question: questionRecordSchema.parse(questions[0]),
    });
  } catch (err) {
    return respondWithError(err);
  }
}

/** GET /api/sessions — list the user's interview sessions. */
export async function GET(): Promise<Response> {
  try {
    const appSession = await requireSession();
    const sessions = await prisma.session.findMany({
      where: { userId: appSession.user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        role: true,
        topic: true,
        level: true,
        difficulty: true,
        state: true,
        rounds: true,
        mode: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return respondWithJson({ sessions });
  } catch (err) {
    return respondWithError(err);
  }
}
