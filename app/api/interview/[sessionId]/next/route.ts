import { NextRequest } from "next/server";

import { advanceToNextQuestion } from "@/lib/api/interviewAdvance";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
): Promise<Response> {
  return advanceToNextQuestion(req, context);
}
