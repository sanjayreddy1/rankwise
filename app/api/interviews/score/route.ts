import { NextRequest } from "next/server";

import { respondWithError, respondWithJson } from "@/lib/api/respondWithError";
import { auth } from "@/lib/auth";
import { sendMail } from "@/lib/mail/smtp";
import { interviewScoreEmailTemplate } from "@/lib/mail/templates";

export const dynamic = "force-dynamic";

interface ScoreBody {
  score?: number;
  metrics?: Array<{ name: string; points: number }>;
  job?: { title?: string; company?: string; level?: string };
  language?: string;
}

/** POST /api/interviews/score — send the interview score as a mail (SMTP). */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    const session = await auth();
    const email = session?.user?.email;
    const body = (await req.json().catch(() => ({}))) as ScoreBody;
    const { subject, html } = interviewScoreEmailTemplate({
      email: email ?? "candidate",
      job: {
        title: body.job?.title ?? "Role",
        company: body.job?.company ?? "Company",
        level: body.job?.level ?? "Level",
      },
      score: body.score ?? 0,
      metrics: body.metrics ?? [],
      language: body.language ?? "",
    });
    const sent = email ? await sendMail({ to: email, subject, html }) : false;
    return respondWithJson({ ok: sent, email: email ?? null, sent });
  } catch (err) {
    return respondWithError(err);
  }
}
