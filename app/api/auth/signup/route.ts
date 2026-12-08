import { randomInt, randomUUID } from "node:crypto";

import { NextRequest } from "next/server";

import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/utils/passwords";
import {
  respondWithError,
  respondWithJson,
  parseJsonBody,
} from "@/lib/api/respondWithError";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { checkRateLimit } from "@/lib/utils/rateLimiter";
import { signupSchema } from "@/schemas/user";
import { ConflictError, RateLimitError, ValidationError } from "@/lib/errors";
import { sendMail } from "@/lib/mail/smtp";
import { welcomeOtpEmailTemplate } from "@/lib/mail/templates";

export const dynamic = "force-dynamic";

/** POST /api/auth/signup — create account + send welcome mail with OTP for confirmation. */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const body = await parseJsonBody<unknown>(req);
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError("Invalid signup payload");

    const rate = checkRateLimit(
      `signup:${parsed.data.email.toLowerCase()}`,
      5,
      300_000,
    );
    if (!rate.ok)
      return respondWithError(new RateLimitError(rate.retryAfterMs ?? 300_000));

    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });
    if (existing && existing.isVerified) {
      throw new ConflictError("An account with this email already exists");
    }

    const shareCode =
      parsed.data.role === "admin"
        ? (existing?.shareCode ||
          randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase())
        : undefined;
    const otp = randomInt(100000, 1000000).toString().padStart(6, "0");

    const user = existing && !existing.isVerified
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: parsed.data.name,
            passwordHash: hashPassword(parsed.data.password),
            role: parsed.data.role,
            shareCode,
            otpCode: otp,
            otpExpiresAt: new Date(Date.now() + 10 * 60_000),
          },
        })
      : await prisma.user.create({
          data: {
            email: parsed.data.email,
            name: parsed.data.name,
            passwordHash: hashPassword(parsed.data.password),
            role: parsed.data.role,
            shareCode,
            otpCode: otp,
            otpExpiresAt: new Date(Date.now() + 10 * 60_000),
          },
        });

    // Acknowledge: mail the OTP for confirmation (security.md §3).
    const { subject, html } = welcomeOtpEmailTemplate({
      email: user.email,
      code: otp,
    });
    const otpSent = await sendMail({
      to: user.email,
      subject,
      html,
    });

    console.log(
      `\n========================================\n[AUTH OTP] User: ${user.email} | Verification Code: ${otp}\n========================================\n`,
    );

    return respondWithJson({
      ok: true,
      otpSent,
      devOtp: !otpSent ? otp : undefined,
      role: user.role,
      ...(shareCode ? { shareCode } : {}),
    });
  } catch (err) {
    return respondWithError(err);
  }
}
