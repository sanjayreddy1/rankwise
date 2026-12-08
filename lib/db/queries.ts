import { Prisma, type AnswerEval, type Session } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import { NotFoundError } from "@/lib/errors";
import type {
  EvaluationRecord,
  QuestionRecord,
  SessionMeta,
  SessionRow,
} from "@/lib/db/types";
import { toQuestions, toSessionMeta } from "@/lib/db/types";

export async function findSession(id: string): Promise<Session | null> {
  return prisma.session.findUnique({ where: { id } });
}

export async function requireSession(id: string): Promise<Session> {
  const session = await findSession(id);
  if (!session) throw new NotFoundError();
  return session;
}

export async function getSessionMeta(id: string): Promise<SessionMeta | null> {
  const session = await findSession(id);
  return session ? toSessionMeta(session) : null;
}

export async function createSession(input: {
  userId: string;
  role: string;
  level: string;
  topic: string;
  difficulty: string;
  rounds: number;
  followupDepth: number;
  mode: string;
  questions: QuestionRecord[];
  jd?: string | null;
  resume?: string | null;
}): Promise<Session> {
  return prisma.session.create({
    data: {
      userId: input.userId,
      role: input.role,
      level: input.level,
      topic: input.topic,
      difficulty: input.difficulty,
      rounds: input.rounds,
      followupDepth: input.followupDepth,
      mode: input.mode,
      state: "SETUP",
      questions: input.questions as unknown as Prisma.InputJsonValue,
      cursor: 0,
      jd: input.jd ?? null,
      resume: input.resume ?? null,
    },
  });
}

export async function setSessionState(
  id: string,
  state: Session["state"],
): Promise<Session> {
  return prisma.session.update({ where: { id }, data: { state } });
}

export async function setSessionQuestionsAndCursor(
  id: string,
  questions: QuestionRecord[],
  cursor: number,
): Promise<Session> {
  return prisma.session.update({
    where: { id },
    data: {
      questions: questions as unknown as Prisma.InputJsonValue,
      cursor,
    },
  });
}

export async function createAnswerEval(input: {
  sessionId: string;
  questionIdx: number;
  questionText: string;
  answerText: string;
  eval: EvaluationRecord;
  metrics?: Prisma.InputJsonValue;
  codeResult?: Prisma.InputJsonValue;
}): Promise<AnswerEval> {
  return prisma.answerEval.create({
    data: {
      sessionId: input.sessionId,
      questionIdx: input.questionIdx,
      questionText: input.questionText,
      answerText: input.answerText,
      metrics: input.metrics,
      score: input.eval.score,
      justification: input.eval.justification,
      rubricUsed: input.eval.rubricUsed as Prisma.InputJsonValue,
      strengths: input.eval.strengths as Prisma.InputJsonValue,
      improvements: input.eval.improvements as Prisma.InputJsonValue,
      star: input.eval.star,
      sentiment: input.eval.sentiment,
      confidence: input.eval.confidence,
      codeResult: input.codeResult,
    },
  });
}

export async function createTranscript(input: {
  sessionId: string;
  userId: string;
  text: string;
  metrics?: Prisma.InputJsonValue;
}): Promise<void> {
  await prisma.transcript.create({
    data: {
      sessionId: input.sessionId,
      userId: input.userId,
      text: input.text,
      metrics: input.metrics,
    },
  });
}

export async function getSessionEvals(id: string): Promise<AnswerEval[]> {
  return prisma.answerEval.findMany({
    where: { sessionId: id },
    orderBy: { questionIdx: "asc" },
  });
}

export async function getSessionWithQuestions(id: string): Promise<{
  session: Session;
  questions: QuestionRecord[];
}> {
  const session = await requireSession(id);
  return { session, questions: toQuestions(session) };
}

export async function getSessionQuestionsAndCursor(id: string): Promise<{
  session: Session;
  questions: QuestionRecord[];
  cursor: number;
}> {
  const session = await requireSession(id);
  return { session, questions: toQuestions(session), cursor: session.cursor };
}

/** Reinterpret an unknown value as the JSON column type Prisma accepts. */
export function asInputJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

/** Session + eagerly-loaded relations (Prisma 7 default selection excludes relations). */
export async function getSessionWithEvals(id: string): Promise<SessionRow> {
  const session = await prisma.session.findUnique({ where: { id } });
  if (!session) throw new NotFoundError();
  const [evals, transcripts] = await Promise.all([
    prisma.answerEval.findMany({
      where: { sessionId: id },
      orderBy: { questionIdx: "asc" },
    }),
    prisma.transcript.findMany({
      where: { sessionId: id },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  return { ...session, evals, transcripts };
}

export async function setSessionStateAndCursor(
  id: string,
  state: string,
  cursor: number,
): Promise<Session> {
  return prisma.session.update({ where: { id }, data: { state, cursor } });
}

/**
 * Move to the next question (skip): cursor++ → next question or DONE
 * (rules.md §4 state machine: NEXT → ASKING / DONE).
 */
export async function advanceSessionToNextQuestion(
  session: Session,
): Promise<{ question: QuestionRecord | null }> {
  const questions = toQuestions(session);
  const nextCursor = session.cursor + 1;
  if (nextCursor < questions.length) {
    await setSessionStateAndCursor(session.id, "ASKING", nextCursor);
    return { question: questions[nextCursor] };
  }
  await setSessionState(session.id, "DONE");
  return { question: null };
}
