/** Analytics dashboard data (prod.md: Dashboard — score trends, topic accuracy, filler trend, weak areas). */
import type { AnswerEval } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import { sessionAccuracy } from "@/lib/eval/scoring";
import type { VoiceMetricsRecord } from "@/lib/db/types";

export interface DashboardSessionRow {
  id: string;
  role: string;
  topic: string;
  level: string;
  difficulty: string;
  state: string;
  createdAt: Date;
  avgScore: number;
}

export interface DashboardData {
  sessions: DashboardSessionRow[];
  scoreTrend: Array<{ label: string; score: number }>;
  topicAccuracy: Array<{
    topic: string;
    accuracy: number;
    avgScore: number;
    passed: number;
    total: number;
  }>;
  fillerTrend: Array<{ label: string; fillerWords: number }>;
  weakAreas: string[];
}

function avgScore(evals: Array<{ score: number }>): number {
  if (evals.length === 0) return 0;
  const sum = evals.reduce((total, e) => total + e.score, 0);
  return Math.round((sum / evals.length) * 10) / 10;
}

export function asStringArray(
  value: AnswerEval["improvements"] | null | undefined,
): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];
}

export async function getDashboardData(userId: string): Promise<DashboardData> {
  const [sessions, evals] = await Promise.all([
    prisma.session.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        role: true,
        topic: true,
        level: true,
        difficulty: true,
        state: true,
        createdAt: true,
        evals: { select: { score: true } },
      },
    }),
    prisma.answerEval.findMany({
      where: { session: { userId } },
      orderBy: { createdAt: "desc" },
      select: {
        sessionId: true,
        session: { select: { topic: true } },
        score: true,
        metrics: true,
        improvements: true,
        createdAt: true,
      },
    }),
  ]);

  // --- Sessions + score trend (prod.md: score trend) ---
  const sessionRows: DashboardSessionRow[] = sessions.map((s) => ({
    id: s.id,
    role: s.role,
    topic: s.topic,
    level: s.level,
    difficulty: s.difficulty,
    state: s.state,
    createdAt: s.createdAt,
    avgScore: avgScore(s.evals),
  }));
  const scoreTrend = sessionRows.slice(0, 10).map((s) => ({
    label: new Date(s.createdAt).toLocaleDateString("en-GB", {
      month: "short",
      day: "numeric",
    }),
    score: s.avgScore,
  }));

  // --- Topic-wise accuracy (prod.md: topic-wise accuracy bars) ---
  const byTopic = new Map<string, Array<(typeof evals)[number]>>();
  for (const e of evals) {
    const existing = byTopic.get(e.session.topic) ?? [];
    existing.push(e);
    byTopic.set(e.session.topic, existing);
  }
  const topicAccuracy = [...byTopic.entries()]
    .map(([topic, rows]) => ({
      topic,
      accuracy: sessionAccuracy(rows),
      avgScore: avgScore(rows),
      passed: rows.filter((r) => r.score >= 7).length,
      total: rows.length,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);

  // --- Filler-word trend (prod.md: filler-word trend) ---
  const fillerByLabel = new Map<string, number>();
  for (const e of evals) {
    const metrics = e.metrics as unknown as VoiceMetricsRecord | null;
    if (!metrics || !Array.isArray(metrics.fillerWords)) continue;
    const label = new Date(e.createdAt).toLocaleDateString("en-GB", {
      month: "short",
      day: "numeric",
    });
    fillerByLabel.set(
      label,
      (fillerByLabel.get(label) ?? 0) + metrics.fillerWords.length,
    );
  }
  const fillerTrend = [...fillerByLabel.entries()]
    .map(([label, fillerWords]) => ({ label, fillerWords }))
    .sort((a, b) => (a.label < b.label ? -1 : 1));

  // --- Weak-area list (prod.md: weak-area ranking) ---
  const improvementCounts = new Map<string, number>();
  for (const e of evals) {
    for (const phrase of asStringArray(e.improvements)) {
      if (phrase.trim().length === 0) continue;
      const key = phrase.slice(0, 80);
      improvementCounts.set(key, (improvementCounts.get(key) ?? 0) + 1);
    }
  }
  const weakAreas = [...improvementCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([phrase]) => phrase)
    .slice(0, 6);

  return {
    sessions: sessionRows,
    scoreTrend,
    topicAccuracy,
    fillerTrend,
    weakAreas,
  };
}
