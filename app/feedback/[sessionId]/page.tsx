import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

import { FeedbackReport } from "@/components/FeedbackReport";
import { asStringArray } from "@/lib/db/analytics";
import { getSessionWithEvals } from "@/lib/db/queries";
import { writeSessionFeedback } from "@/lib/gemini/feedback";

export const dynamic = "force-dynamic";

/** Feedback report screen (prod.md): score card, per-answer feedback, session feedback. */
export default async function FeedbackPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const appSession = await getSession();
  if (!appSession) redirect("/auth/signin");
  const session = await getSessionWithEvals(sessionId);
  if (session.userId !== appSession.user.id) redirect("/auth/signin");

  const evals = session.evals;
  const sessionFeedback = await writeSessionFeedback({
    role: session.role,
    topic: session.topic,
    difficulty: session.difficulty,
    evaluations: evals.map((e) => ({
      question: e.questionText,
      answer: e.answerText,
      score: e.score,
      justification: e.justification,
      strengths: asStringArray(e.strengths),
      improvements: asStringArray(e.improvements),
    })),
  });

  return (
    <FeedbackReport
      session={session}
      evals={evals}
      sessionFeedback={sessionFeedback}
    />
  );
}
