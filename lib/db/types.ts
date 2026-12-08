import type { AnswerEval, Session, Transcript } from "@prisma/client";

/**
 * Prisma 7 note: `Session` (the default selection) excludes relations.
 * `SessionRow` = Session + eagerly-loaded relations (evals, transcripts).
 */
export interface SessionRow extends Session {
  evals: AnswerEval[];
  transcripts: Transcript[];
}

/** Gemini judge output for a question/answer (rules.md §3 §5). */
export interface EvaluationRecord {
  score: number;
  justification: string;
  rubricUsed: string[];
  strengths: string[];
  improvements: string[];
  star?: string;
  sentiment?: string;
  confidence?: string;
}

/** Sandboxed code execution report (rules.md §4: pass rate, complexity, style). */
export interface CodeResultRecord {
  passRate: number;
  passed: number;
  total: number;
  output?: string;
  durationMs: number;
  complexity: number;
  styleScore: number;
}

/** Voice metrics derived from the transcription (filler words, pace, pauses). */
export interface VoiceMetricsRecord {
  durationSec: number;
  wordsPerMinute: number;
  pauses: number;
  fillerWords: string[];
  fillerRate: number;
}

export interface SessionMeta {
  id: string;
  userId: string;
  state: string;
  role: string;
  level: string;
  topic: string;
  difficulty: string;
  rounds: number;
  followupDepth: number;
  mode: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface QuestionRecord {
  text: string;
  role: string;
  level: string;
  topic: string;
  difficulty: string;
  tags: string[];
  code: boolean;
  language?: "node" | "python";
  /** Generated follow-up texts for this question (rules.md: depth capped). */
  followups: string[];
  /** Index of the base question this question is a follow-up of. */
  followupOf?: number;
  answer?: string;
  eval?: EvaluationRecord;
  codeResult?: CodeResultRecord;
}

export function toSessionMeta(s: Session): SessionMeta {
  return {
    id: s.id,
    userId: s.userId,
    state: s.state,
    role: s.role,
    level: s.level,
    topic: s.topic,
    difficulty: s.difficulty,
    rounds: s.rounds,
    followupDepth: s.followupDepth,
    mode: s.mode,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

export function toQuestions(s: Session): QuestionRecord[] {
  const raw = s.questions as unknown as QuestionRecord[];
  return Array.isArray(raw) ? raw : [];
}

export function questionAt(
  s: Session,
  index: number,
): QuestionRecord | undefined {
  if (index < 0) return undefined;
  return toQuestions(s)[index];
}

export function toEvaluations(s: SessionRow): AnswerEval[] {
  return s.evals.slice().sort((a, b) => a.questionIdx - b.questionIdx);
}
