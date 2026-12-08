/** Score aggregation + clamping (rules.md: 0–10, justifications attached). */

/** Clamp to 0–10, rounding to the nearest integer. */
export function clampScore(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(10, Math.round(value)));
}

export function meanScore(scores: number[]): number {
  if (scores.length === 0) return 0;
  return scores.reduce((sum, score) => sum + score, 0) / scores.length;
}

/** Average of per-answer scores (0–10, 1 decimal). */
export function aggregateScore(evals: Array<{ score: number }>): number {
  if (evals.length === 0) return 0;
  return Math.round(meanScore(evals.map((e) => e.score)) * 10) / 10;
}

/** % of answers scored ≥ 7 ("good answers", similar to human-grader pass rate). */
export function sessionAccuracy(evals: Array<{ score: number }>): number {
  if (evals.length === 0) return 0;
  const passed = evals.filter((e) => e.score >= 7).length;
  return Math.round((passed / evals.length) * 100);
}
