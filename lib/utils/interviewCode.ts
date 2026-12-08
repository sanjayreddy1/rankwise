import { randomBytes } from "node:crypto";

/** Generate an 8-character interview access code for candidates (security.md). */
export function generateInterviewCode(): string {
  return randomBytes(4).toString("hex").toUpperCase();
}
