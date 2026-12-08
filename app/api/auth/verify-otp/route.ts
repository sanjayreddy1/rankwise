import { NextRequest } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/db/prisma";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { checkRateLimit } from "@/lib/utils/rateLimiter";
import {
  respondWithError,
  respondWithJson,
  parseJsonBody,
} from "@/lib/api/respondWithError";
import {
  RateLimitError,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";

export const dynamic = "force-dynamic";

/** POST /api/auth/verify-otp — confirm account with the OTP sent by mail. */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const body = await parseJsonBody<unknown>(req);
    const parsed = z
      .object({
        email: z.email(),
        code: z.string().trim().min(1).max(20),
      })
      .safeParse(body);
    if (!parsed.success)
      throw new ValidationError("Invalid verification payload");

    const rate = checkRateLimit(
      `verify-otp:${parsed.data.email.toLowerCase()}`,
      10,
      300_000,
    );
    if (!rate.ok)
      return respondWithError(new RateLimitError(rate.retryAfterMs ?? 300_000));

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });
    const ok =
      user !== null &&
      user.otpCode !== null &&
      user.otpExpiresAt !== null &&
      user.otpExpiresAt > new Date() &&
      user.otpCode === parsed.data.code;
    if (!ok) throw new UnauthorizedError("Invalid or expired OTP");

    await prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true, otpCode: null, otpExpiresAt: null },
    });

    return respondWithJson({ ok: true });
  } catch (err) {
    return respondWithError(err);
  }
}
