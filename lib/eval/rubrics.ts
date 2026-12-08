/** Rubric definitions per difficulty (rules.md §3, §5: every score carries a justification + rubric criteria). */
export interface RubricCriteria {
  id: string;
  label: string;
  description: string;
}

const BASE: RubricCriteria[] = [
  {
    id: "correctness",
    label: "Correctness",
    description: "Core statements are accurate and technically sound.",
  },
  {
    id: "clarity",
    label: "Clarity",
    description: "The answer is easy to follow and well-organized.",
  },
];

export function getRubric(difficulty: string): RubricCriteria[] {
  switch (difficulty) {
    case "easy":
      return BASE;
    case "medium":
      return [
        ...BASE,
        {
          id: "completeness",
          label: "Completeness",
          description: "All aspects of the question are addressed.",
        },
        {
          id: "depth",
          label: "Depth",
          description: "Substantive detail beyond surface facts.",
        },
      ];
    case "hard":
      return [
        ...BASE,
        {
          id: "completeness",
          label: "Completeness",
          description: "All aspects of the question are addressed.",
        },
        {
          id: "depth",
          label: "Depth",
          description: "Substantive detail beyond surface facts.",
        },
        {
          id: "rigor",
          label: "Rigor",
          description:
            "Correct technical precision; edge cases and trade-offs considered.",
        },
      ];
    case "expert":
      return [
        ...getRubric("hard"),
        {
          id: "breadth",
          label: "Breadth",
          description:
            "Connects the topic to related systems, tools, or ecosystem knowledge.",
        },
        {
          id: "impact",
          label: "Impact",
          description:
            "Considers real-world consequences, trade-offs, and operational reality.",
        },
      ];
    default:
      return getRubric("medium");
  }
}

export function rubricSummary(difficulty: string): string[] {
  return getRubric(difficulty).map((c) => `${c.id}: ${c.description}`);
}
