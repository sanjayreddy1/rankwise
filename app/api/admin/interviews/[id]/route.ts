import { NextRequest } from "next/server";

import { requireSession } from "@/lib/auth";
import { TypedError } from "@/lib/errors";
import { respondWithError, respondWithJson } from "@/lib/api/respondWithError";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

function asCandidates(
  value: unknown,
): Array<{ email?: string; atsPass?: boolean; atsScore?: number }> {
  return Array.isArray(value) ? value : [];
}

/** GET /api/admin/interviews/[id] — admin interview detail with candidate ATS results. */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const appSession = await requireSession();
    const { id } = await context.params;
    const interview = await prisma.interview.findFirst({
      where: { id, userId: appSession.user.id },
      select: {
        id: true,
        jd: true,
        code: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        candidates: true,
      },
    });
    if (!interview)
      throw new TypedError("NOT_FOUND", "Interview not found", 404);
    const candidates = asCandidates(interview.candidates);
    return respondWithJson({
      ...interview,
      candidates,
      atsPassed: candidates.filter((c) => c.atsPass).length,
    });
  } catch (err) {
    return respondWithError(err);
  }
}
