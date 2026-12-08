import { NextRequest } from "next/server";
import { requireSession } from "@/lib/auth";
import { TypedError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/utils/csrf";
import {
  respondWithError,
  respondWithJson,
  parseJsonBody,
} from "@/lib/api/respondWithError";
import { prisma } from "@/lib/db/prisma";
import { z } from "zod";

export const dynamic = "force-dynamic";

/** GET /api/admin/users — list all registered candidates and admins. */
export async function GET(): Promise<Response> {
  try {
    const appSession = await requireSession();
    if (appSession.user.role !== "admin") {
      throw new TypedError("FORBIDDEN", "Admins only", 403);
    }

    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isVerified: true,
        createdAt: true,
        _count: {
          select: {
            sessions: true,
            interviews: true,
          },
        },
      },
    });

    const rows = users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      isVerified: u.isVerified,
      createdAt: u.createdAt,
      sessionsCount: u._count.sessions,
      interviewsCount: u._count.interviews,
    }));

    return respondWithJson({ ok: true, users: rows });
  } catch (err) {
    return respondWithError(err);
  }
}

/** DELETE /api/admin/users — securely delete a user and cascade their interview sessions. */
export async function DELETE(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const appSession = await requireSession();
    if (appSession.user.role !== "admin") {
      throw new TypedError("FORBIDDEN", "Admins only", 403);
    }

    const body = await parseJsonBody<unknown>(req);
    const parsed = z.object({ userId: z.string().min(1) }).safeParse(body);
    if (!parsed.success) {
      throw new TypedError("VALIDATION_ERROR", "Missing userId to delete", 422);
    }

    const targetUserId = parsed.data.userId;

    // Prevent admin from deleting themselves
    if (targetUserId === appSession.user.id) {
      throw new TypedError("FORBIDDEN", "You cannot delete your own admin account", 400);
    }

    const userToDelete = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: {
        sessions: { select: { id: true } },
        interviews: { select: { id: true } },
      },
    });

    if (!userToDelete) {
      throw new TypedError("NOT_FOUND", "User not found", 404);
    }

    const sessionIds = userToDelete.sessions.map((s) => s.id);
    const interviewIds = userToDelete.interviews.map((i) => i.id);

    // Run cascade delete transaction
    await prisma.$transaction(async (tx) => {
      // 1. Delete evaluations associated with the user's sessions
      if (sessionIds.length > 0) {
        await tx.answerEval.deleteMany({
          where: { sessionId: { in: sessionIds } },
        });
        await tx.transcript.deleteMany({
          where: { sessionId: { in: sessionIds } },
        });
      }

      // Also clean any transcripts tied directly to this userId
      await tx.transcript.deleteMany({
        where: { userId: targetUserId },
      });

      // 2. Unlink any sessions pointing to interviews owned by this admin
      if (interviewIds.length > 0) {
        await tx.session.updateMany({
          where: { interviewId: { in: interviewIds } },
          data: { interviewId: null },
        });
        await tx.interview.deleteMany({
          where: { userId: targetUserId },
        });
      }

      // 3. Delete user's sessions
      await tx.session.deleteMany({
        where: { userId: targetUserId },
      });

      // 4. Finally delete the user
      await tx.user.delete({
        where: { id: targetUserId },
      });
    });

    return respondWithJson({
      ok: true,
      message: `User ${userToDelete.email} and associated data successfully deleted.`,
    });
  } catch (err) {
    return respondWithError(err);
  }
}
