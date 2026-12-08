/** Score computation: out of 100, split into 5 metrics of 20 points each. */

export interface ScoreMetric {
  name: string;
  points: number;
}

export interface ScoreBreakdown {
  total: number;
  metrics: ScoreMetric[];
}

function clamp20(n: number): number {
  return Math.max(0, Math.min(20, Math.round(n)));
}

/** Average per-answer quality of a set of answers (0-20 each). */
function answerPoints(answers: string[]): number {
  const scores = answers.map((a) => {
    const len = a.trim().length;
    if (len === 0) return 0;
    return len < 40 ? 12 : 20;
  });
  if (scores.length === 0) return 0;
  const total = scores.reduce<number>((s, x) => s + x, 0);
  return clamp20(total / scores.length);
}

export function computeScore(input: {
  basics: string[];
  scenario: string;
  codingCode: string;
  review: string[];
}): ScoreBreakdown {
  const metrics: ScoreMetric[] = [];

  // 1. Job-requirement basics (20) — how well the basics answered the job questions.
  metrics.push({
    name: "Job requirements & basics",
    points: answerPoints(input.basics),
  });

  // 2. Coding solution (20) — an attempt in the IDE counts.
  metrics.push({
    name: "Coding solution (IDE)",
    points: input.codingCode.trim().length > 0 ? 20 : 0,
  });

  // 3. Code-review answers (20).
  metrics.push({
    name: "Code review answers",
    points: answerPoints(input.review),
  });

  // 4. Scenario answer (20).
  const scenarioLen = input.scenario.trim().length;
  const scenarioPoints =
    scenarioLen >= 80 ? 20 : scenarioLen >= 40 ? 12 : scenarioLen > 0 ? 6 : 0;
  metrics.push({ name: "Scenario-based answer", points: scenarioPoints });

  // 5. Communication & depth (20).
  const words = [...input.basics, ...input.review]
    .join(" ")
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
  metrics.push({
    name: "Communication & depth",
    points: clamp20(Math.min(20, Math.round(words / 8))),
  });

  return { total: metrics.reduce((s, m) => s + m.points, 0), metrics };
}
