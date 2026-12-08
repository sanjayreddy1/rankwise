import { NextRequest } from "next/server";

import { requireOwnedSession } from "@/lib/api/sessionAccess";
import {
  parseJsonBody,
  respondWithError,
  respondWithJson,
} from "@/lib/api/respondWithError";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { runCodeSandbox } from "@/lib/eval/codeSandbox";
import { setSessionQuestionsAndCursor } from "@/lib/db/queries";
import { questionAt, toQuestions } from "@/lib/db/types";
import { codeRunSchema } from "@/schemas";
import { ValidationError } from "@/lib/errors";

/** POST /api/code/run — rules.md §4: pass rate, complexity, style. Sandboxed (security.md §6). */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const body = await parseJsonBody<unknown>(req);
    const parsed = codeRunSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError("Invalid code run payload");
    const { sessionId, language, code, tests } = parsed.data;

    const { session } = await requireOwnedSession(sessionId);
    const result = await runCodeSandbox({ language, code, tests });

    // Store the code result on the active question for the feedback report.
    const questions = toQuestions(session);
    const question = questionAt(session, session.cursor);
    if (question) {
      const updated = [...questions];
      updated[session.cursor] = { ...question, codeResult: result };
      await setSessionQuestionsAndCursor(sessionId, updated, session.cursor);
    }

    return respondWithJson(result);
  } catch (err) {
    return respondWithError(err);
  }
}
