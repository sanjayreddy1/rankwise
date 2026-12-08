import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { respondWithError, respondWithJson } from "@/lib/api/respondWithError";

export const dynamic = "force-dynamic";

/** DELETE /api/me — account deletion (security.md §7):
 *  removes sessions, transcripts and analytics; also the user row itself. */
export async function DELETE(): Promise<Response> {
  try {
    const appSession = await requireSession();
    const userId = appSession.user.id;
    await prisma.$transaction([
      prisma.answerEval.deleteMany({ where: { session: { userId } } }),
      prisma.transcript.deleteMany({ where: { userId } }),
      prisma.session.deleteMany({ where: { userId } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);
    return respondWithJson({ ok: true });
  } catch (err) {
    return respondWithError(err);
  }
}
