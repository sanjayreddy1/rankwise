import { TypedError } from "@/lib/errors";

/**
 * Interview state machine (rules.md §4):
 *   SETUP → ASKING → LISTENING → EVALUATING → FOLLOWUP → ASKING → …
 *   EVALUATING → NEXT → ASKING / DONE; FOLLOWUP → ASKING; SUMMARY → DONE.
 */
export type SessionState =
  | "SETUP"
  | "ASKING"
  | "LISTENING"
  | "EVALUATING"
  | "FOLLOWUP"
  | "NEXT"
  | "SUMMARY"
  | "DONE";

export const SESSION_STATES: readonly SessionState[] = [
  "SETUP",
  "ASKING",
  "LISTENING",
  "EVALUATING",
  "FOLLOWUP",
  "NEXT",
  "SUMMARY",
  "DONE",
] as const;

const TRANSITIONS: Record<SessionState, readonly SessionState[]> = {
  SETUP: ["ASKING"],
  ASKING: ["EVALUATING", "LISTENING", "DONE"],
  LISTENING: ["EVALUATING", "ASKING"],
  EVALUATING: ["ASKING", "FOLLOWUP", "NEXT"],
  FOLLOWUP: ["ASKING"],
  NEXT: ["ASKING", "DONE"],
  SUMMARY: ["DONE"],
  DONE: [],
};

export function canTransition(from: SessionState, to: SessionState): boolean {
  return (TRANSITIONS[from] ?? []).includes(to);
}

export function assertTransition(from: SessionState, to: SessionState): void {
  if (!canTransition(from, to)) {
    throw new TypedError(
      "STATE_ERROR",
      `Invalid state transition: ${from} -> ${to}`,
      409,
    );
  }
}
