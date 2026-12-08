import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    session: { findMany: vi.fn() },
    answerEval: { findMany: vi.fn() },
  },
}));

import { prisma } from "@/lib/db/prisma";
import { getDashboardData } from "@/lib/db/analytics";

describe("getDashboardData (analytics)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("aggregates sessions, topic accuracy and weak areas from evals", async () => {
    vi.mocked(prisma.session.findMany).mockResolvedValueOnce([
      {
        id: "s1",
        role: "backend",
        topic: "APIs",
        level: "mid",
        difficulty: "medium",
        state: "DONE",
        createdAt: new Date("2026-11-20"),
        evals: [{ score: 8 }, { score: 6 }],
      },
    ] as never);
    vi.mocked(prisma.answerEval.findMany).mockResolvedValueOnce([
      { sessionId: "s1", session: { topic: "APIs" }, score: 8, metrics: null, improvements: ["Be clearer"], createdAt: new Date("2026-11-20") },
      { sessionId: "s1", session: { topic: "APIs" }, score: 6, metrics: null, improvements: [], createdAt: new Date("2026-11-20") },
    ] as never);

    const data = await getDashboardData("user-1");
    expect(data.sessions).toHaveLength(1);
    expect(data.sessions[0]?.avgScore).toBe(7);
    expect(data.scoreTrend).toHaveLength(1);
    expect(data.topicAccuracy[0]?.accuracy).toBe(50); // scores 6, 8 → one ≥ 7
    expect(data.weakAreas).toEqual(["Be clearer"]);
  }, 15000);
});
