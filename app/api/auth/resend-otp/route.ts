import { randomInt } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/db/prisma";
import {
  respondWithError,
  respondWithJson,
  parseJsonBody,
} from "@/lib/api/respondWithError";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { checkRateLimit } from "@/lib/utils/rateLimiter";
import { RateLimitError, NotFoundError, ValidationError } from "@/lib/errors";
import { sendMail } from "@/lib/mail/smtp";
import { welcomeOtpEmailTemplate } from "@/lib/mail/templates";

export const dynamic = "force-dynamic";

const resendSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
});

/** POST /api/auth/resend-otp — Re-dispatch a fresh 6-digit confirmation OTP. */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const body = await parseJsonBody<unknown>(req);
    const parsed = resendSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Please provide a valid email address");
    }

    const email = parsed.data.email;
    const rate = checkRateLimit(`resend-otp:${email}`, 5, 300_000);
    if (!rate.ok) {
      return respondWithError(new RateLimitError(rate.retryAfterMs ?? 300_000));
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });
    if (!user) {
      throw new NotFoundError("No account found for this email address");
    }
    if (user.isVerified) {
      return respondWithJson({
        ok: true,
        alreadyVerified: true,
        message: "Account is already verified. You can log in.",
      });
    }

    const freshOtp = randomInt(100000, 1000000).toString().padStart(6, "0");
    await prisma.user.update({
      where: { id: user.id },
      data: {
        otpCode: freshOtp,
        otpExpiresAt: new Date(Date.now() + 10 * 60_000),
      },
    });

    const { subject, html } = welcomeOtpEmailTemplate({
      email: user.email,
      code: freshOtp,
    });
    const sent = await sendMail({
      to: user.email,
      subject,
      html,
    });

    console.log(
      `\n========================================\n[AUTH RESEND OTP] User: ${user.email} | Verification Code: ${freshOtp}\n========================================\n`,
    );

    return respondWithJson({
      ok: true,
      sent,
      devOtp: !sent ? freshOtp : undefined,
    });
  } catch (err) {
    return respondWithError(err);
  }
}
