import { NextRequest } from "next/server";

import { advanceToNextQuestion } from "@/lib/api/interviewAdvance";

/** POST /api/interview/[sessionId]/skip — advance without answering (design.md: capsule button). */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
): Promise<Response> {
  return advanceToNextQuestion(req, context);
}
