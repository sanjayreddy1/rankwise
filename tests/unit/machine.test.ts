import { describe, expect, it } from "vitest";

import {
  assertTransition,
  canTransition,
  type SessionState,
} from "@/lib/session/machine";

describe("interview state machine (rules.md §4)", () => {
  it("allows the documented chain", () => {
    const chain: Array<[SessionState, SessionState]> = [
      ["SETUP", "ASKING"],
      ["ASKING", "LISTENING"],
      ["LISTENING", "EVALUATING"],
      ["EVALUATING", "ASKING"],
      ["EVALUATING", "FOLLOWUP"],
      ["FOLLOWUP", "ASKING"],
      ["EVALUATING", "NEXT"],
      ["NEXT", "ASKING"],
      ["ASKING", "DONE"],
      ["SUMMARY", "DONE"],
    ];
    for (const [from, to] of chain) {
      expect(canTransition(from, to), `${from} -> ${to}`).toBe(true);
    }
  });

  it("rejects invalid transitions", () => {
    const invalid: Array<[SessionState, SessionState]> = [
      ["SETUP", "FOLLOWUP"],
      ["DONE", "ASKING"],
      ["ASKING", "FOLLOWUP"],
      ["FOLLOWUP", "NEXT"],
      ["NEXT", "EVALUATING"],
      ["EVALUATING", "DONE"],
    ];
    for (const [from, to] of invalid) {
      expect(canTransition(from, to), `${from} -> ${to}`).toBe(false);
      expect(() => assertTransition(from, to)).toThrow();
    }
  });
});
