import { NextRequest } from "next/server";
import { respondWithError, respondWithJson } from "@/lib/api/respondWithError";
import { NotFoundError } from "@/lib/errors";
import { findMeetingByCode } from "@/lib/db/meetings";

export const dynamic = "force-dynamic";

/**
 * GET /api/meetings/[code] — Fetch meeting metadata for room connection.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> },
): Promise<Response> {
  try {
    const { code } = await params;
    const meeting = await findMeetingByCode(code);
    if (!meeting) {
      throw new NotFoundError("Meeting not found or code is invalid");
    }

    return respondWithJson({
      ok: true,
      meeting: {
        id: meeting.id,
        title: meeting.title,
        code: meeting.code,
        hostName: meeting.hostName ?? "Meeting Host",
        status: meeting.status,
        inviteesCount: meeting.invitees.length,
        createdAt: meeting.createdAt,
      },
    });
  } catch (err) {
    return respondWithError(err);
  }
}
