import { describe, expect, it } from "vitest";

import {
  QUESTION_BANK,
  filterAlreadyAsked,
  findBankQuestions,
} from "@/lib/data/questionBank";

describe("question bank (rules.md §2: RAG over a curated bank)", () => {
  it("has a non-empty curated bank", () => {
    expect(QUESTION_BANK.length).toBeGreaterThan(0);
  });

  it("filters by role and difficulty", () => {
    const found = findBankQuestions({ role: "backend", difficulty: "hard" });
    expect(found.length).toBeGreaterThan(0);
    for (const q of found) {
      expect(q.role).toBe("backend");
      expect(q.difficulty).toBe("hard");
    }
  });

  it("removes already-asked questions", () => {
    const remaining = filterAlreadyAsked(
      ["What is the difference between == and === in JavaScript?"],
      ["What is the difference between == and === in JavaScript?"],
    );
    expect(remaining).toHaveLength(0);
    expect(filterAlreadyAsked(["A"], [])).toEqual(["A"]);
  });
});
