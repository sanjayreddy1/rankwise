/** Versioned prompt for Groq follow-up questions (rules.md §2/§4). */
export interface FollowupContext {
  depthRemaining: number;
  question: string;
  answer: string;
  topic: string;
  role: string;
  level: string;
}

export const FOLLOWUP_PROMPT = {
  version: "v1",
  system: [
    "You are an expert technical interviewer running a mock interview.",
    "You may ask exactly ONE follow-up question about the candidate's most recent answer.",
    "The question must be a single line, ending with a question mark.",
    "Respond with ONLY the question text — no JSON, no preamble, no quotes.",
  ].join("\n"),
  user: (ctx: FollowupContext): string =>
    [
      `Topic: ${ctx.topic}. Role: ${ctx.role}. Level: ${ctx.level}.`,
      `There are ${ctx.depthRemaining} follow-up level(s) remaining in this interview.`,
      `Question: ${ctx.question}`,
      `Answer: ${ctx.answer}`,
      "Ask one short probing follow-up question that digs deeper into the answer.",
    ].join("\n"),
} as const;
