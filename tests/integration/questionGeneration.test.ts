import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock the Gemini client before importing the module under test (rules.md §6: integration tests with mocked APIs).
vi.mock("@/lib/gemini/client", () => ({
  generateContent: vi.fn(),
}));

import { generateContent } from "@/lib/gemini/client";
import { generateQuestions } from "@/lib/gemini/generation";

describe("generateQuestions (integration, mocked Gemini)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validated questions from Gemini JSON output", async () => {
    vi.mocked(generateContent).mockResolvedValueOnce({
      text: JSON.stringify({
        questions: [
          { text: "Explain the event loop", code: false, tags: ["runtime"] },
          { text: "Design a URL shortener", code: false, tags: [] },
        ],
      }),
    });
    const questions = await generateQuestions({
      count: 2,
      role: "backend",
      level: "mid",
      topic: "APIs",
      difficulty: "medium",
      alreadyAsked: [],
    });
    expect(questions).toHaveLength(2);
    expect(questions[0]?.text).toBe("Explain the event loop");
    expect(questions[0]?.role).toBe("backend");
    expect(questions[1]?.text).toBe("Design a URL shortener");
  });

  it("filters duplicates against already-asked questions", async () => {
    vi.mocked(generateContent).mockResolvedValueOnce({
      text: JSON.stringify({
        questions: [
          { text: "Explain closures", code: false },
          { text: "Explain the event loop", code: false },
        ],
      }),
    });
    const questions = await generateQuestions({
      count: 2,
      role: "frontend",
      level: "entry",
      topic: "JavaScript",
      difficulty: "easy",
      alreadyAsked: ["Explain the event loop"],
    });
    expect(questions.map((q) => q.text)).toEqual(["Explain closures"]);
  });

  it("retries once and then throws if the model returns nothing", async () => {
    vi.mocked(generateContent).mockResolvedValue({ text: "not json" });
    await expect(
      generateQuestions({
        count: 1,
        role: "backend",
        level: "mid",
        topic: "SQL",
        difficulty: "medium",
        alreadyAsked: [],
      }),
    ).rejects.toThrow("Failed to generate interview questions");
  });
});
