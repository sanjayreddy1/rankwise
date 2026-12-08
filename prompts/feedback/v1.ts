/** Versioned prompt for the Gemini session-level feedback report. */
export interface SessionFeedbackContext {
  role: string;
  topic: string;
  difficulty: string;
  evaluations: Array<{
    question: string;
    answer: string;
    score: number;
    justification: string;
    strengths: string[];
    improvements: string[];
  }>;
}

export const SESSION_FEEDBACK_PROMPT = {
  version: "v1",
  system: [
    "You are an expert technical interviewer writing a session-level feedback report.",
    "Respond with ONLY a JSON object (no prose, no markdown code fences):",
    '{"strengths":["..."],"weaknesses":["..."],"plan":["..."]}',
    "- strengths: up to 6 concise highlights across the session.",
    "- weaknesses: up to 6 concise gaps to improve.",
    "- plan: up to 6 concrete improvement steps the candidate should practice.",
    "- Never invent facts that are not supported by the listed answers.",
  ].join("\n"),
  user: (ctx: SessionFeedbackContext): string =>
    [
      `Role: ${ctx.role}. Topic: ${ctx.topic}. Difficulty: ${ctx.difficulty}.`,
      "Session evaluations:",
      ...ctx.evaluations.map(
        (e) =>
          `Q: ${e.question}\nA: ${e.answer}\nScore: ${e.score}\nJustification: ${e.justification}\nStrengths: ${e.strengths.join("; ")}\nImprovements: ${e.improvements.join("; ")}`,
      ),
      "Write the session feedback now.",
    ].join("\n"),
} as const;
