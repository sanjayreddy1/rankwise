import { NextRequest } from "next/server";
import { z } from "zod";

import {
  respondWithError,
  respondWithJson,
  parseJsonBody,
} from "@/lib/api/respondWithError";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { checkRateLimit } from "@/lib/utils/rateLimiter";
import { RateLimitError, ValidationError } from "@/lib/errors";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/admin-login — admin login via share code (security.md §2).
 * Server-side: forwards to the NextAuth credentials callback with
 * { shareCode } and copies the Set-Cookie headers onto the response.
 */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const body = await parseJsonBody<unknown>(req);
    const parsed = z
      .object({ shareCode: z.string().trim().min(1).max(40) })
      .safeParse(body);
    if (!parsed.success)
      throw new ValidationError("Missing or invalid share code");

    const rate = checkRateLimit(
      `admin-login:${parsed.data.shareCode}`,
      5,
      300_000,
    );
    if (!rate.ok)
      return respondWithError(new RateLimitError(rate.retryAfterMs ?? 300_000));

    const callbackUrl = new URL("/api/auth/callback/credentials", req.url).href;
    const res = await fetch(callbackUrl, {
      method: "POST",
      body: JSON.stringify({ shareCode: parsed.data.shareCode }),
      headers: { "Content-Type": "application/json" },
    });
    const setCookies: string[] =
      typeof res.headers.getSetCookie === "function"
        ? res.headers.getSetCookie()
        : [];
    if (!res.ok) {
      return respondWithJson(
        { ok: false, message: "Invalid share code or not an admin account." },
        401,
      );
    }
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...(setCookies.length > 0
          ? { "Set-Cookie": setCookies.join("; ") }
          : {}),
      },
    });
  } catch (err) {
    return respondWithError(err);
  }
}
