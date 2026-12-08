import { NextRequest } from "next/server";

import { requireSession } from "@/lib/auth";
import { TypedError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/utils/csrf";
import {
  respondWithError,
  respondWithJson,
  parseJsonBody,
} from "@/lib/api/respondWithError";
import { analyzeResume } from "@/lib/gemini/resumeAnalysis";
import { inviteEmailTemplate } from "@/lib/mail/templates";
import { sendMail } from "@/lib/mail/smtp";
import { generateInterviewCode } from "@/lib/utils/interviewCode";
import { prisma } from "@/lib/db/prisma";
import { z } from "zod";

export const dynamic = "force-dynamic";

const candidateSchema = z.object({
  email: z.email().trim().min(1).max(254),
  resume: z.string().trim().min(1).max(10000),
});

interface AdminRow {
  id: string;
  jd: string;
  code: string;
  status: string;
  createdAt: Date;
  atsPassed: number;
}

function toAdminRow(row: {
  id: string;
  jd: string;
  code: string;
  status: string;
  createdAt: Date;
  candidates: unknown;
}): AdminRow {
  const candidates = Array.isArray(row.candidates) ? row.candidates : [];
  return {
    id: row.id,
    jd: row.jd,
    code: row.code,
    status: row.status,
    createdAt: row.createdAt,
    atsPassed: candidates.filter((c) => (c as { atsPass?: boolean }).atsPass)
      .length,
  };
}

/** GET /api/admin/interviews — list the admin's interviews. */
export async function GET(): Promise<Response> {
  try {
    const appSession = await requireSession();
    const interviews = await prisma.interview.findMany({
      where: { userId: appSession.user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        jd: true,
        code: true,
        status: true,
        createdAt: true,
        candidates: true,
      },
    });
    return respondWithJson({ interviews: interviews.map(toAdminRow) });
  } catch (err) {
    return respondWithError(err);
  }
}

/** POST /api/admin/interviews — create an interview: JD + candidates (email + resume).
 *  Runs the ATS scanner on each resume (rules.md; security.md) and mails
 *  the interview code to candidates via SMTP (security.md §7). */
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
        candidates: z.array(candidateSchema).min(1).max(10),
      })
      .safeParse(body);
    if (!parsed.success)
      throw new TypedError(
        "VALIDATION_ERROR",
        "Invalid interview creation payload",
        422,
      );

    const code = generateInterviewCode();
    const existing = await prisma.interview.findUnique({ where: { code } });
    if (existing)
      throw new TypedError(
        "VALIDATION_ERROR",
        "Code collision — please try again",
        409,
      );

    const analyses = await Promise.all(
      parsed.data.candidates.map((c) =>
        analyzeResume(c.resume, {
          jd: parsed.data.jd,
          role: "Software Engineer",
        }),
      ),
    );

    const candidates = parsed.data.candidates.map((c, i) => ({
      email: c.email,
      resume: c.resume,
      atsScore: analyses[i]?.atsScore ?? 0,
      atsPass: analyses[i]?.atsPass ?? false,
    }));

    const anyPass = candidates.some((c) => c.atsPass);
    const interview = await prisma.interview.create({
      data: {
        userId: appSession.user.id,
        jd: parsed.data.jd,
        code,
        status: anyPass ? "scheduled" : "active",
        candidates: candidates as never,
      },
    });

    // Mail the invite to each candidate concurrently (security.md: SMTP for mailing).
    const inviteUrl = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/interview?code=${code}`;
    const emailPromises = candidates.map((c) => {
      const { subject, html } = inviteEmailTemplate({
        code,
        jdPreview: interview.jd.slice(0, 200),
        atsScore: c.atsScore,
        atsPass: c.atsPass,
        inviteUrl,
      });
      return sendMail({ to: c.email, subject, html }).catch(() => false);
    });
    await Promise.allSettled(emailPromises);

    return respondWithJson({
      ok: true,
      interview: {
        id: interview.id,
        code,
        status: interview.status,
        atsPassed: candidates.filter((c) => c.atsPass).length,
        jd: interview.jd,
        createdAt: interview.createdAt,
      },
    });
  } catch (err) {
    return respondWithError(err);
  }
}
