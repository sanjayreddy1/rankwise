/**
 * Curated question bank (rules.md §2: RAG over a bank avoids repeats).
 * Gemini generates role-aware questions; this bank is the fallback pool.
 */
export interface BankEntry {
  text: string;
  role: string;
  level: string;
  topic: string;
  difficulty: string;
  tags: string[];
  code?: boolean;
}

export const QUESTION_BANK: BankEntry[] = [
  {
    text: "What is the difference between == and === in JavaScript?",
    role: "frontend",
    level: "entry",
    topic: "JavaScript",
    difficulty: "easy",
    tags: ["javascript", "types"],
  },
  {
    text: "Explain how the event loop works in the browser.",
    role: "frontend",
    level: "entry",
    topic: "JavaScript",
    difficulty: "medium",
    tags: ["javascript", "runtime"],
  },
  {
    text: "What happens when you call Array.map with no callback? Why would you ever want that?",
    role: "frontend",
    level: "entry",
    topic: "JavaScript",
    difficulty: "hard",
    tags: ["javascript", "arrays"],
  },
  {
    text: "How does CSS specificity work, and when would you use !important?",
    role: "frontend",
    level: "mid",
    topic: "CSS",
    difficulty: "medium",
    tags: ["css", "specificity"],
  },
  {
    text: "Explain the difference between 'let', 'const', and 'var' scoping rules.",
    role: "frontend",
    level: "entry",
    topic: "JavaScript",
    difficulty: "easy",
    tags: ["javascript", "scope"],
  },
  {
    text: "How does React state batching work, and why does it matter for performance?",
    role: "frontend",
    level: "mid",
    topic: "React",
    difficulty: "medium",
    tags: ["react", "performance"],
  },
  {
    text: "What is the useEffect cleanup function and when is it called?",
    role: "frontend",
    level: "mid",
    topic: "React",
    difficulty: "medium",
    tags: ["react", "effects"],
  },
  {
    text: "What is the difference between props and state in React?",
    role: "frontend",
    level: "entry",
    topic: "React",
    difficulty: "easy",
    tags: ["react", "state"],
  },
  {
    text: "How do you handle authentication state in a React application?",
    role: "frontend",
    level: "mid",
    topic: "React",
    difficulty: "medium",
    tags: ["react", "auth"],
  },
  {
    text: "Explain the difference between createElement, JSX, and hyperscript libraries.",
    role: "frontend",
    level: "mid",
    topic: "React",
    difficulty: "hard",
    tags: ["react", "hyperscript"],
  },
  {
    text: "What is the difference between SQL and NoSQL databases?",
    role: "backend",
    level: "entry",
    topic: "SQL",
    difficulty: "easy",
    tags: ["sql", "nosql", "databases"],
  },
  {
    text: "How does an API endpoint differ from a service function?",
    role: "backend",
    level: "entry",
    topic: "APIs",
    difficulty: "easy",
    tags: ["apis", "architecture"],
  },
  {
    text: "Explain the N+1 query problem and how to detect it.",
    role: "backend",
    level: "mid",
    topic: "SQL",
    difficulty: "medium",
    tags: ["sql", "performance"],
  },
  {
    text: "What is a database index and when would you add one?",
    role: "backend",
    level: "mid",
    topic: "SQL",
    difficulty: "medium",
    tags: ["sql", "indexes"],
  },
  {
    text: "How does JWT authentication differ from session-based auth?",
    role: "backend",
    level: "mid",
    topic: "Auth",
    difficulty: "medium",
    tags: ["auth", "jwt"],
  },
  {
    text: "What are the trade-offs between REST and GraphQL for your project?",
    role: "backend",
    level: "mid",
    topic: "APIs",
    difficulty: "hard",
    tags: ["apis", "graphql"],
  },
  {
    text: "How would you design a database schema for an e-commerce product catalog?",
    role: "backend",
    level: "senior",
    topic: "SQL",
    difficulty: "hard",
    tags: ["sql", "design"],
  },
  {
    text: "What is ACID and how does it apply to database transactions?",
    role: "backend",
    level: "senior",
    topic: "SQL",
    difficulty: "hard",
    tags: ["sql", "transactions"],
  },
  {
    text: "Explain a complex system design you have built before and the trade-offs you faced.",
    role: "fullstack",
    level: "senior",
    topic: "System Design",
    difficulty: "expert",
    tags: ["system-design"],
  },
  {
    text: "How do you debug a production outage when logs are inconclusive?",
    role: "backend",
    level: "senior",
    topic: "Debugging",
    difficulty: "expert",
    tags: ["debugging"],
  },
  {
    text: "Write a function to find the k largest numbers in an array. How would you test it?",
    role: "backend",
    level: "mid",
    topic: "Data Structures",
    difficulty: "medium",
    tags: ["algorithms"],
    code: true,
  },
  {
    text: "Implement a function to reverse a linked list and explain its time complexity.",
    role: "backend",
    level: "mid",
    topic: "Data Structures",
    difficulty: "medium",
    tags: ["algorithms", "linked-list"],
    code: true,
  },
  {
    text: "How do you approach code reviews? What do you look for first?",
    role: "backend",
    level: "mid",
    topic: "Process",
    difficulty: "medium",
    tags: ["process"],
  },
  {
    text: "Tell me about a time a bug you introduced slipped through to production and how you handled it.",
    role: "backend",
    level: "senior",
    topic: "Debugging",
    difficulty: "expert",
    tags: ["debugging", "process"],
  },
  {
    text: "How do you handle conflicts when two people on the team disagree on an architecture decision?",
    role: "backend",
    level: "senior",
    topic: "Process",
    difficulty: "expert",
    tags: ["process"],
  },
];

/** Filter the curated bank by setup filters (similarity to Gemini-generated set). */
export function findBankQuestions(filters: {
  role?: string;
  level?: string;
  topic?: string;
  difficulty?: string;
}): BankEntry[] {
  return QUESTION_BANK.filter(
    (q) =>
      (filters.role === undefined || q.role === filters.role) &&
      (filters.level === undefined || q.level === filters.level) &&
      (filters.topic === undefined || q.topic === filters.topic) &&
      (filters.difficulty === undefined || q.difficulty === filters.difficulty),
  );
}

/** Remove questions from the set that already appeared in the session (case-insensitive). */
export function filterAlreadyAsked(
  questions: string[],
  alreadyAsked: string[],
): string[] {
  const seen = new Set(
    alreadyAsked.map((q) => q.trim().toLowerCase().replace(/\s+/g, " ")),
  );
  return questions.filter((q) => {
    const normalized = q.trim().toLowerCase().replace(/\s+/g, " ");
    return normalized.length > 0 && !seen.has(normalized);
  });
}

export default QUESTION_BANK;
