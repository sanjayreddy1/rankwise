import { describe, expect, it } from "vitest";

import { generateInterviewCode } from "@/lib/utils/interviewCode";

describe("generateInterviewCode (admin interview codes)", () => {
  it("generates 8-char uppercase codes that are unique", () => {
    const a = generateInterviewCode();
    const b = generateInterviewCode();
    expect(a).toMatch(/^[0-9A-F]{8}$/);
    expect(a).not.toBe(b);
  });
});
