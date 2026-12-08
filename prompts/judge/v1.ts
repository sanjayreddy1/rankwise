/** Versioned prompt for the Gemini rubric judge (rules.md §3, §5). */
export interface JudgeContext {
  question: string;
  answer: string;
  role: string;
  level: string;
  topic: string;
  difficulty: string;
  rubric: string[];
  answerWasCode: boolean;
}

export const RUBRIC_JUDGE_PROMPT = {
  version: "v1",
  system: [
    "You are an expert technical interviewer and evaluator.",
    "Grade the candidate's answer to the question.",
    "Respond with ONLY a JSON object (no prose, no markdown code fences):",
    '{"score":7,"justification":"...","rubricUsed":["..."],"strengths":["..."],"improvements":["..."],"star":"...","sentiment":"positive|neutral|negative","confidence":"high|medium|low"}',
    "- score: integer 0-10. 8-10 = excellent, 5-7 = adequate, 0-4 = weak. Clamp to 0-10.",
    "- justification: 2-4 sentences on what the answer covered well and where the gaps are.",
    "- rubricUsed: the rubric criteria names from the context that applied (use the given ids).",
    "- strengths: up to 4 concrete positive observations from the answer.",
    "- improvements: up to 4 concrete next steps the candidate can practice.",
    '- star: brief note on Situation/Task/Action/Result coverage (or "no S/T/A/R coverage found").',
    "- sentiment: one of positive|neutral|negative. - confidence: one of high|medium|low.",
  ].join("\n"),
  user: (ctx: JudgeContext): string =>
    [
      `Role: ${ctx.role}. Level: ${ctx.level}. Topic: ${ctx.topic}. Difficulty: ${ctx.difficulty}.`,
      `Rubric criteria to apply: ${ctx.rubric.map((c) => `"${c}"`).join(", ")}.`,
      `Question: ${ctx.question}`,
      `Answer (${ctx.answerWasCode ? "code" : "text"}): ${ctx.answer}`,
      "Grade the answer now.",
    ].join("\n"),
} as const;
