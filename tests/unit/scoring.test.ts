import { describe, expect, it } from "vitest";

import {
  aggregateScore,
  clampScore,
  meanScore,
  sessionAccuracy,
} from "@/lib/eval/scoring";

describe("scoring (rules.md: 0–10, clamped)", () => {
  it("clamps scores to 0–10", () => {
    expect(clampScore(12)).toBe(10);
    expect(clampScore(-3)).toBe(0);
    expect(clampScore(7.4)).toBe(7);
    expect(clampScore(7.5)).toBe(8);
    expect(clampScore(NaN)).toBe(0);
    expect(clampScore(Infinity)).toBe(10);
  });

  it("aggregates average scores", () => {
    expect(aggregateScore([])).toBe(0);
    expect(aggregateScore([{ score: 10 }, { score: 4 }, { score: 8 }])).toBe(
      7.3,
    );
    expect(meanScore([1, 2, 3])).toBe(2);
  });

  it("computes session accuracy as % of answers ≥ 7", () => {
    expect(sessionAccuracy([])).toBe(0);
    expect(sessionAccuracy([{ score: 9 }, { score: 7 }, { score: 6 }])).toBe(
      67,
    );
    expect(sessionAccuracy([{ score: 7 }])).toBe(100);
  });
});
