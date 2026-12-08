import { NextRequest } from "next/server";
import { z } from "zod";

import { requireSession } from "@/lib/auth";
import { analyzeResume } from "@/lib/gemini/resumeAnalysis";
import { assertSameOrigin } from "@/lib/utils/csrf";
import {
  respondWithError,
  respondWithJson,
  parseJsonBody,
} from "@/lib/api/respondWithError";
import { TypedError } from "@/lib/errors";

export const dynamic = "force-dynamic";

/** POST /api/admin/ats — ad-hoc ATS scan of a resume against a JD. */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const appSession = await requireSession();
    if (appSession.user.role !== "admin") {
      throw new TypedError("FORBIDDEN", "Admins only", 403);
    }
    const body = await parseJsonBody<unknown>(req);
    const parsed = z
      .object({
        jd: z.string().trim().min(10).max(5000),
        resumeText: z.string().trim().min(10).max(10000),
      })
      .safeParse(body);
    if (!parsed.success)
      throw new TypedError("VALIDATION_ERROR", "Invalid ATS scan payload", 422);
    const result = await analyzeResume(parsed.data.resumeText, {
      jd: parsed.data.jd,
      role: "Software Engineer",
    });
    return respondWithJson(result);
  } catch (err) {
    return respondWithError(err);
  }
}
