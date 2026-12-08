import { describe, expect, it } from "vitest";

import { estimateComplexity, estimateStyleScore } from "@/lib/eval/codeSandbox";

describe("codeSandbox heuristics (rules.md: report complexity + style)", () => {
  it("estimates complexity", () => {
    expect(estimateComplexity("")).toBe(1);
    expect(estimateComplexity("const x = 1;")).toBe(1);
    expect(estimateComplexity("if (a) {}")).toBe(2);
    expect(estimateComplexity("for (;;) { if (a) break; }")).toBeGreaterThanOrEqual(3);
  });

  it("estimates style score", () => {
    expect(estimateStyleScore("const x = 1;")).toBe(100);
    expect(estimateStyleScore("line\ttab")).toBeLessThan(100);
    const long = `const x = "${"a".repeat(90)}";`;
    expect(estimateStyleScore(long)).toBeLessThan(100);
  });
});
