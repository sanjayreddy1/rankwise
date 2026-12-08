import type { Session } from "@prisma/client";

import { requireSession } from "@/lib/auth";
import { requireSession as requireRow } from "@/lib/db/queries";
import { UnauthorizedError } from "@/lib/errors";

/** Auth + ownership guard used by all interview/dashboard API routes. */
export async function requireOwnedSession(sessionId: string): Promise<{
  session: Session;
  userId: string;
}> {
  const appSession = await requireSession();
  const session = await requireRow(sessionId);
  if (session.userId !== appSession.user.id) {
    throw new UnauthorizedError("Session not found");
  }
  return { session, userId: appSession.user.id };
}
