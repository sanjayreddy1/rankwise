/** AI-hosted interview question bank — spoken-style questions, a professional interviewer voice. */

export interface JobInfo {
  title: string;
  company: string;
  level: "Entry" | "Junior" | "Mid" | "Senior" | "Staff";
  requirements: string[];
}

/** Basic round: core questions about the job requirements, asked before the coding round. */
export function basicQuestionsFor(job: JobInfo): string[] {
  const reqs =
    job.requirements.length > 0
      ? job.requirements
      : ["please describe the key responsibilities of this role"];
  return [
    `You are applying for the ${job.title} role at ${job.company} at the ${job.level} level. Tell me about yourself and what draws you to this role.`,
    ...reqs.map(
      (r) =>
        `How do you approach ${r}, and how much experience do you have with it?`,
    ),
    `You mentioned our culture and values, why does this environment matter to you?`,
  ];
}

/** Coding round: the single coding question. */
export const CODING_QUESTION =
  "Write a function that removes duplicate elements from a sorted array, returning a new array without duplicates. I would like you to use one of C, C++, Java or Python. You choose the language.";

export type ReviewLevel = "basic" | "intermediate" | "hard" | "extreme";

export interface ReviewQuestion {
  level: ReviewLevel;
  text: string;
}

/** Code-review round: 2 basic, 2 intermediate, 2 hard, 1 extreme hard. */
export const reviewQuestions: ReviewQuestion[] = [
  {
    level: "basic",
    text: "Walk me through your solution step by step. What does it do and why?",
  },
  {
    level: "basic",
    text: "What input did you use to test the solution, and what output did you expect?",
  },
  {
    level: "intermediate",
    text: "How does your solution handle edge cases, for example an empty array or an array with no duplicates?",
  },
  {
    level: "intermediate",
    text: "What is the time and space complexity of your solution. Could it be improved?",
  },
  {
    level: "hard",
    text: "Compare your solution with the standard library approach, for example std::unique or a HashSet. When would you prefer each?",
  },
  {
    level: "hard",
    text: "How would you extend the function to handle unsorted input, or other element types such as strings?",
  },
  {
    level: "extreme",
    text: "Refactor the solution to the most robust and idiomatic version you can write, then walk me through it again.",
  },
];

/** Final scenario-based question during the code-review round. */
export const SCENARIO_QUESTION =
  "Describe a scenario from a real project where you had to write similar duplicate removal logic. What tradeoffs did you make?";
