import { z } from "zod";

export const ROLES = [
  "frontend",
  "backend",
  "fullstack",
  "data",
  "mobile",
  "infra",
] as const;
export type Role = (typeof ROLES)[number];

export const LEVELS = ["entry", "mid", "senior", "staff"] as const;
export type Level = (typeof LEVELS)[number];

export const DIFFICULTIES = ["easy", "medium", "hard", "expert"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const MODES = ["text", "voice"] as const;
export type Mode = (typeof MODES)[number];

/** prod.md: Setup — role, level, topic, difficulty, rounds, follow-up depth, mode. */
export const setupSchema = z.object({
  role: z.enum(ROLES),
  level: z.enum(LEVELS),
  topic: z.string().trim().min(1).max(80),
  difficulty: z.enum(DIFFICULTIES),
  rounds: z.number().int().min(1).max(10),
  followupDepth: z.number().int().min(0).max(3),
  mode: z.enum(MODES),
  resume: z.string().trim().max(20000).optional(),
});

export type SetupSchema = z.infer<typeof setupSchema>;

export const sessionMetaSchema = z.object({
  id: z.string().min(1),
  state: z.string().min(1),
  role: z.string().min(1),
  topic: z.string().min(1),
  level: z.string().min(1),
  difficulty: z.string().min(1),
  rounds: z.number().int().min(1),
  followupDepth: z.number().int().min(0),
  mode: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const sessionQuestionSchema = z.object({
  text: z.string().min(1),
  code: z.boolean(),
  language: z.string().max(20).optional(),
  followups: z.array(z.string().max(500)).default([]),
  followupOf: z.number().int().optional(),
});

export const questionRecordSchema = z.object({
  text: z.string().min(1).max(500),
  role: z.string().min(1).max(60),
  level: z.string().min(1).max(60),
  topic: z.string().min(1).max(80),
  difficulty: z.string().min(1).max(20),
  tags: z.array(z.string()).max(8).default([]),
  code: z.boolean().default(false),
  language: z.string().max(20).optional(),
  followups: z.array(z.string().max(500)).default([]),
  followupOf: z.number().int().optional(),
  answer: z.string().max(10000).optional(),
  eval: z.record(z.string(), z.unknown()).optional(),
});

export type QuestionRecordSchema = z.infer<typeof questionRecordSchema>;

export const evalSummarySchema = z.object({
  questionText: z.string(),
  answerText: z.string(),
  score: z.number().int().min(0).max(10),
  justification: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  star: z.string().optional(),
  sentiment: z.string().optional(),
  confidence: z.string().optional(),
  codeResult: z.record(z.string(), z.unknown()).optional(),
});

export type EvalSummarySchema = z.infer<typeof evalSummarySchema>;

/** POST /api/interview/[sessionId]/answer — text answer + optional voice metrics. */
export const answerSchema = z.object({
  text: z.string().min(1).max(10000),
  metrics: z
    .object({
      durationSec: z.number().optional(),
      wordsPerMinute: z.number().optional(),
      pauses: z.number().optional(),
      fillerWords: z.array(z.string()).optional(),
      fillerRate: z.number().optional(),
    })
    .optional(),
});

export type AnswerSchema = z.infer<typeof answerSchema>;
