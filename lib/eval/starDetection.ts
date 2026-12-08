/** Behavioral Round: STAR-structure detection + sentiment/confidence notes (rules.md §2). */

export interface StarAnalysis {
  coverage: number; // 0–4: count of detected S/T/A/R coverage markers
  situation: boolean;
  task: boolean;
  action: boolean;
  result: boolean;
}

const SITUATION_KEYWORDS = [
  "context",
  "background",
  "when",
  "my team",
  "our client",
  "the team",
  "scenario",
  "assignment",
  "project",
  "situation",
];
const TASK_KEYWORDS = [
  "needed",
  "goal",
  "objective",
  "problem",
  "challenge",
  "task",
  "required",
  "asked to",
  "response to",
];
const ACTION_KEYWORDS = [
  "i ",
  "did",
  "built",
  "implemented",
  "designed",
  "wrote",
  "used",
  "drove",
  "led",
  "fixed",
  "ran",
  "created",
  "deployed",
  "upgraded",
  "refactored",
  "migrated",
  "changed",
  "tested",
];
const RESULT_KEYWORDS = [
  "result",
  "achieved",
  "reduced",
  "improved",
  "saved",
  "increased",
  "delivered",
  "shipped",
  "cut",
  "led to",
  "outcome",
  "completed",
];

export function detectSTAR(answer: string): StarAnalysis {
  const lower = answer.toLowerCase();
  const situation = SITUATION_KEYWORDS.some((k) => lower.includes(k));
  const task = TASK_KEYWORDS.some((k) => lower.includes(k));
  const action = ACTION_KEYWORDS.some((k) => lower.includes(k));
  const result = RESULT_KEYWORDS.some((k) => lower.includes(k));
  const found = [
    situation && "Situation",
    task && "Task",
    action && "Action",
    result && "Result",
  ].filter(Boolean);
  return {
    coverage: found.length,
    situation,
    task,
    action,
    result,
  };
}

export function starSummary(answer: string): string {
  const s = detectSTAR(answer);
  const found = [
    s.situation && "Situation",
    s.task && "Task",
    s.action && "Action",
    s.result && "Result",
  ]
    .filter(Boolean)
    .join(", ");
  return s.coverage >= 3
    ? `STAR coverage: ${found || "all four"}.`
    : "Weak S/T/A/R coverage — restate the situation, task, action, and result clearly.";
}

export default { detectSTAR, starSummary };
