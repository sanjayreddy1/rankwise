import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/gemini/client", () => ({
  generateContent: vi.fn(),
}));

import { generateContent } from "@/lib/gemini/client";
import { judgeAnswer } from "@/lib/gemini/judging";

describe("judgeAnswer (integration, mocked Gemini)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const ctx = {
    question: "Explain the event loop",
    answer: "It processes tasks from the queue.",
    role: "backend",
    level: "mid",
    topic: "APIs",
    difficulty: "medium",
    rubric: ["correctness", "depth"],
    answerWasCode: false,
  };

  it("returns a clamped score + justification + rubric + strengths/improvements", async () => {
    vi.mocked(generateContent).mockResolvedValueOnce({
      text: JSON.stringify({
        score: 14, // out of range — must clamp to 10
        justification: "Covers the basics of the event loop.",
        rubricUsed: ["correctness"],
        strengths: ["Gives a clear overview"],
        improvements: ["Add complexity analysis"],
        sentiment: "positive",
        confidence: "high",
      }),
    });
    const evalRecord = await judgeAnswer(ctx);
    expect(evalRecord.score).toBe(10);
    expect(evalRecord.justification).toContain("Covers the basics");
    expect(evalRecord.rubricUsed).toEqual(["correctness"]);
    expect(evalRecord.strengths).toHaveLength(1);
    expect(evalRecord.improvements).toHaveLength(1);
    expect(evalRecord.sentiment).toBe("positive");
  });

  it("fails gracefully when the judge returns invalid output twice", async () => {
    vi.mocked(generateContent).mockResolvedValue({ text: "not json" });
    const evalRecord = await judgeAnswer(ctx);
    expect(evalRecord.score).toBe(0);
    expect(evalRecord.justification.toLowerCase()).toContain(
      "evaluation unavailable",
    );
    expect(evalRecord.rubricUsed).toEqual(ctx.rubric);
  });
});
