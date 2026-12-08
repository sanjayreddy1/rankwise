import { describe, expect, it } from "vitest";

import { detectSTAR, starSummary } from "@/lib/eval/starDetection";

describe("STAR detection (rules.md: behavioral round)", () => {
  it("detects full STAR coverage", () => {
    const text =
      "My team needed a fix for the flaky deploy. I built a retry loop with backoff, " +
      "and the incident recovered within minutes after we shipped it; the MTTR reduced by 50%.";
    const s = detectSTAR(text);
    expect(s.coverage).toBe(4);
    expect(s.situation).toBe(true);
    expect(s.task).toBe(true);
    expect(s.action).toBe(true);
    expect(s.result).toBe(true);
    expect(starSummary(text)).toContain("coverage");
  });

  it("detects weak coverage", () => {
    const s = detectSTAR("I fixed it using a script.");
    expect(s.coverage).toBeLessThan(4);
  });

  it("returns 0 coverage for empty answers", () => {
    expect(detectSTAR("").coverage).toBe(0);
  });
});
