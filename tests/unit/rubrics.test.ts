import { describe, expect, it } from "vitest";

import { getRubric, rubricSummary } from "@/lib/eval/rubrics";

describe("rubrics (rules.md §3, §5: justification + criteria)", () => {
  it("grows with difficulty", () => {
    expect(getRubric("easy")).toHaveLength(2);
    expect(getRubric("medium").length).toBeGreaterThan(2);
    expect(getRubric("hard").length).toBeGreaterThan(getRubric("medium").length);
    expect(getRubric("expert").length).toBeGreaterThan(getRubric("hard").length);
  });

  it("contains the documented criteria ids", () => {
    const ids = new Set(getRubric("expert").map((c) => c.id));
    for (const id of ["correctness", "clarity", "completeness", "depth", "rigor", "breadth", "impact"]) {
      expect(ids.has(id), id).toBe(true);
    }
  });

  it("defaults to medium for unknown difficulties", () => {
    expect(getRubric("unknown-difficulty").length).toBe(getRubric("medium").length);
  });

  it("rubricSummary returns id + description", () => {
    const lines = rubricSummary("easy");
    expect(lines[0]).toMatch(/correctness: /);
    expect(lines[1]).toMatch(/clarity: /);
  });
});
