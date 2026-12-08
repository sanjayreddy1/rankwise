import { NextRequest } from "next/server";
import { z } from "zod";

import { requireSession } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { checkRateLimit } from "@/lib/utils/rateLimiter";
import {
  parseJsonBody,
  respondWithError,
  respondWithJson,
} from "@/lib/api/respondWithError";
import { RateLimitError, ValidationError } from "@/lib/errors";
import { createMeetingRecord, listHostMeetings } from "@/lib/db/meetings";
import { sendMail } from "@/lib/mail/smtp";
import { meetingInviteEmailTemplate } from "@/lib/mail/templates";

export const dynamic = "force-dynamic";

const createMeetingSchema = z.object({
  title: z.string().trim().min(2, "Meeting name is required").max(120),
  invitees: z
    .array(z.string().trim().email("Please provide valid email addresses"))
    .min(1, "At least one invitee email is required")
    .max(25),
});

/**
 * POST /api/meetings — Admin/Host creates a WebRTC face-to-face video meeting.
 * Generates unique meeting code & sends invitation email with joining link.
 */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const appSession = await requireSession();

    const body = await parseJsonBody<unknown>(req);
    const parsed = createMeetingSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? "Invalid meeting parameters",
      );
    }

    const rate = checkRateLimit(`meet-create:${appSession.user.id}`, 15, 60_000);
    if (!rate.ok) {
      return respondWithError(new RateLimitError(rate.retryAfterMs ?? 60_000));
    }

    const meeting = await createMeetingRecord({
      title: parsed.data.title,
      hostId: appSession.user.id,
      hostName: appSession.user.name ?? "Meeting Host",
      hostEmail: appSession.user.email,
      invitees: parsed.data.invitees,
    });

    const hostHeader = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000";
    const proto = req.headers.get("x-forwarded-proto") || "http";
    const origin = process.env.NEXTAUTH_URL || `${proto}://${hostHeader}`;
    const joinUrl = `${origin}/meeting/${meeting.code}`;

    // Dispatch SMTP meeting invitations asynchronously
    const emailPromises = parsed.data.invitees.map((email) => {
      const { subject, html } = meetingInviteEmailTemplate({
        meetingTitle: meeting.title,
        hostName: appSession.user.name || "Interview Lead",
        meetingCode: meeting.code,
        joinUrl,
        recipientEmail: email,
      });
      return sendMail({ to: email, subject, html }).catch(() => false);
    });

    await Promise.allSettled(emailPromises);

    return respondWithJson({
      ok: true,
      meeting,
      joinUrl,
      invitationsSent: parsed.data.invitees.length,
    });
  } catch (err) {
    return respondWithError(err);
  }
}

/**
 * GET /api/meetings — List meetings created by host.
 */
export async function GET(): Promise<Response> {
  try {
    const appSession = await requireSession();
    const meetings = await listHostMeetings(appSession.user.id);
    return respondWithJson({ ok: true, meetings });
  } catch (err) {
    return respondWithError(err);
  }
}
