/** Versioned prompt for Gemini question generation (rules.md: prompts versioned, never inline). */
export interface QuestionGenerationContext {
  count: number;
  role: string;
  level: string;
  topic: string;
  difficulty: string;
  alreadyAsked: string[];
}

export const QUESTION_GENERATION_PROMPT = {
  version: "v1",
  system: [
    "You are an expert technical interviewer for software engineering roles.",
    "Generate high-quality interview questions for mock interviews.",
    "Respond with ONLY a JSON object (no prose, no markdown code fences):",
    '{"questions":[{"text":"...","code":false,"tags":["..."]}]}',
    '- Each "text" is a standalone, clear single question.',
    '- Set "code" to true only for questions where the answer is best given as code (coding challenges); otherwise false.',
    '- "tags": 0-4 short keywords describing the subtopic.',
    "- Avoid repeating or closely paraphrasing anything in alreadyAsked.",
  ].join("\n"),
  user: (ctx: QuestionGenerationContext): string =>
    [
      `Generate ${ctx.count} interview questions for a ${ctx.level}-level ${ctx.role} candidate on the topic "${ctx.topic}".`,
      `Difficulty: ${ctx.difficulty}.`,
      ctx.alreadyAsked.length > 0
        ? `Already asked this session (do not repeat, paraphrase, or closely echo):\n${ctx.alreadyAsked.map((q) => `- ${q}`).join("\n")}`
        : "",
      "Respond with the JSON object only.",
    ]
      .filter(Boolean)
      .join("\n"),
} as const;
