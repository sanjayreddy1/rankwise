"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useEffect, useState } from "react";
import Link from "next/link";

import { Card } from "@/components/ui/Card";
import { COLORS } from "@/lib/theme/tokens";
import type { DashboardData } from "@/lib/db/analytics";

interface InterviewRow {
  id: string;
  jd: string;
  code: string;
  status: string;
  createdAt: Date;
  candidates: unknown[];
}

export function Dashboard({
  data,
  interviews,
}: {
  data: DashboardData;
  interviews: InterviewRow[];
}) {
  const sessions = data.sessions;
  const avgScore =
    sessions.length > 0
      ? Math.round((sessions.reduce((s, x) => s + x.avgScore, 0) / sessions.length) * 10) / 10
      : 0;

  const [ringMounted, setRingMounted] = useState(false);
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);

  useEffect(() => {
    setRingMounted(true);
  }, []);

  const RING_R = 76;
  const RING_C = 2 * Math.PI * RING_R;
  const ringPct = Math.min(1, avgScore / 10);

  return (
    <main className="page-enter max-content" style={{ paddingTop: 36, paddingBottom: 64 }}>
      {/* Top Banner */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 32,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 32 }}>Candidate Dashboard</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            Track your mock interview scores, delivery cadence, and technical topic mastery.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <Link href="/practice" className="btn btn-secondary">
            Practice Sandbox
          </Link>
          <Link href="/setup" className="btn btn-primary">
            + New Mock Interview
          </Link>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <Card>
          <div className="uppercase-label" style={{ marginBottom: 6 }}>
            Overall Score
          </div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--volt)" }}>
            {avgScore} <span style={{ fontSize: 18, color: "var(--fg-muted)" }}>/ 10</span>
          </div>
          <div className="text-12 muted" style={{ marginTop: 4 }}>
            {avgScore >= 8 ? "🔥 Strong Hire Caliber" : avgScore >= 6 ? "👍 Solid Competency" : "🚀 Keep Practicing"}
          </div>
        </Card>

        <Card>
          <div className="uppercase-label" style={{ marginBottom: 6 }}>
            Sessions Completed
          </div>
          <div style={{ fontSize: 32, fontWeight: 800 }}>{sessions.length}</div>
          <div className="text-12 muted" style={{ marginTop: 4 }}>
            Technical &amp; Behavioral mocks
          </div>
        </Card>

        <Card>
          <div className="uppercase-label" style={{ marginBottom: 6 }}>
            Topics Evaluated
          </div>
          <div style={{ fontSize: 32, fontWeight: 800 }}>{data.topicAccuracy.length}</div>
          <div className="text-12 muted" style={{ marginTop: 4 }}>
            Across all engineering domains
          </div>
        </Card>

        <Card>
          <div className="uppercase-label" style={{ marginBottom: 6 }}>
            Identified Weak Areas
          </div>
          <div style={{ fontSize: 32, fontWeight: 800, color: data.weakAreas.length > 0 ? "var(--rose)" : "var(--emerald)" }}>
            {data.weakAreas.length}
          </div>
          <div className="text-12 muted" style={{ marginTop: 4 }}>
            {data.weakAreas.length > 0 ? "Targeted study recommended" : "No critical gaps detected"}
          </div>
        </Card>
      </div>

      {/* Middle Grid: Radial Readiness + Score Trend */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: 20,
          marginBottom: 24,
        }}
      >
        {/* Radial Gauge Card */}
        <Card
          className="card--elevated"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            padding: 28,
          }}
        >
          <div style={{ position: "relative", width: 170, height: 170, flexShrink: 0 }}>
            <svg width={170} height={170} viewBox="0 0 170 170" style={{ transform: "rotate(-90deg)" }}>
              <circle
                cx={85}
                cy={85}
                r={RING_R}
                stroke="var(--border-color)"
                strokeWidth={12}
                fill="none"
              />
              <circle
                cx={85}
                cy={85}
                r={RING_R}
                stroke={COLORS.volt}
                strokeWidth={12}
                fill="none"
                strokeDasharray={`${RING_C} ${RING_C}`}
                strokeDashoffset={ringMounted ? RING_C * (1 - ringPct) : RING_C}
                strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)" }}
              />
            </svg>
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div style={{ fontSize: 28, fontWeight: 800, color: "var(--fg)" }}>
                {Math.round(ringPct * 100)}%
              </div>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--fg-muted)" }}>READINESS</div>
            </div>
          </div>

          <div>
            <h4 style={{ margin: "0 0 8px" }}>Interview Readiness</h4>
            <p className="muted" style={{ fontSize: 13, margin: "0 0 12px" }}>
              Based on your rubric benchmarks, STAR response structure, and delivery cadence.
            </p>
            <div className="badge badge-volt">
              {avgScore >= 8 ? "Ready for FAANG Screen" : "Ready for Mid-Level Screen"}
            </div>
          </div>
        </Card>

        {/* Score Progression Trend */}
        <Card className="card--elevated" style={{ padding: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h4 style={{ margin: 0 }}>Score Trend (Over Time)</h4>
            <span className="text-12 muted">0 - 10 Scale</span>
          </div>

          {data.scoreTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={data.scoreTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="var(--border-color)" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="var(--fg-subtle)" fontSize={12} />
                <YAxis domain={[0, 10]} stroke="var(--fg-subtle)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    borderColor: "var(--border-color)",
                    borderRadius: 8,
                    color: "var(--fg)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke={COLORS.volt}
                  strokeWidth={3}
                  dot={{ fill: COLORS.navy, stroke: COLORS.volt, strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ textAlign: "center", padding: "40px 0" }} className="muted">
              Complete your first mock interview to see progression trends.
            </div>
          )}
        </Card>
      </div>

      {/* Topic Accuracy Breakdown */}
      <Card className="card--elevated" style={{ marginBottom: 24, padding: 28 }}>
        <h4 style={{ margin: "0 0 16px" }}>Domain &amp; Topic Competency</h4>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {data.topicAccuracy.length > 0 ? (
            data.topicAccuracy.map((t) => (
              <div
                key={t.topic}
                onClick={() => setExpandedTopic(expandedTopic === t.topic ? null : t.topic)}
                style={{
                  padding: "12px 16px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--surface-raised)",
                  border: "1px solid var(--border-color)",
                  cursor: "pointer",
                  transition: "var(--transition)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{t.topic}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="text-12 muted">
                      {t.passed} / {t.total} answers passed (≥7)
                    </span>
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: 14,
                        color: t.accuracy >= 70 ? "var(--emerald)" : "var(--volt)",
                      }}
                    >
                      {Math.round(t.accuracy)}%
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    height: 8,
                    background: "var(--surface-border)",
                    borderRadius: 4,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${Math.max(4, t.accuracy)}%`,
                      background: t.accuracy >= 70 ? "var(--emerald)" : "var(--volt)",
                      transition: "width 0.5s ease",
                    }}
                  />
                </div>

                {expandedTopic === t.topic && (
                  <div
                    style={{
                      marginTop: 12,
                      paddingTop: 10,
                      borderTop: "1px dashed var(--border-color)",
                      fontSize: 13,
                    }}
                    className="muted"
                  >
                    Average Score: {t.avgScore}/10 · Recommended Action: Run a focused mock in{" "}
                    <strong>{t.topic}</strong> to improve STAR depth and technical precision.
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="muted" style={{ textAlign: "center", padding: "20px 0" }}>
              No topic history available yet.
            </div>
          )}
        </div>
      </Card>

      {/* Weak Areas & Filler Words Trend Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 20,
          marginBottom: 24,
        }}
      >
        {/* Weak Areas */}
        <Card>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <span style={{ fontSize: 18 }}>🎯</span>
            <h4 style={{ margin: 0 }}>Target Improvement Areas</h4>
          </div>
          {data.weakAreas.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {data.weakAreas.map((w) => (
                <div
                  key={w}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--surface-raised)",
                    borderLeft: "3px solid var(--rose)",
                    fontSize: 13,
                  }}
                >
                  {w}
                </div>
              ))}
            </div>
          ) : (
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              No critical weak areas flagged. You are answering with strong technical rigor!
            </p>
          )}
        </Card>

        {/* Filler Word Trend */}
        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h4 style={{ margin: 0 }}>Filler Words Cadence</h4>
            <span className="text-12 muted">Target: &lt; 2 per answer</span>
          </div>
          {data.fillerTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={data.fillerTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="var(--border-color)" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="var(--fg-subtle)" fontSize={11} />
                <YAxis stroke="var(--fg-subtle)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    borderColor: "var(--border-color)",
                    borderRadius: 8,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="fillerWords"
                  stroke="var(--sky)"
                  strokeWidth={2}
                  dot={{ fill: "var(--sky)" }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="muted" style={{ textAlign: "center", padding: "40px 0", fontSize: 13 }}>
              Voice metrics recorded in audio mode will appear here.
            </div>
          )}
        </Card>
      </div>

      {/* Recent Sessions Table */}
      <Card className="card--elevated" style={{ padding: 28, marginBottom: 24 }}>
        <h4 style={{ margin: "0 0 16px" }}>Recent Interview History</h4>
        {sessions.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {sessions.map((s) => (
              <div
                key={s.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  padding: "12px 16px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--surface-raised)",
                  border: "1px solid var(--border-color)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    {s.topic || "General Interview"}
                  </div>
                  <div className="text-12 muted" style={{ marginTop: 2 }}>
                    {s.role} · {s.level} · {new Date(s.createdAt).toLocaleDateString()}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span className="badge badge-volt">Score: {s.avgScore}/10</span>
                  <Link
                    href={`/feedback/${encodeURIComponent(s.id)}`}
                    className="btn btn-secondary"
                    style={{ fontSize: 12, padding: "6px 14px", minHeight: 32 }}
                  >
                    View Report →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="muted" style={{ textAlign: "center", padding: "30px 0" }}>
            No past sessions yet. Launch your first mock interview above!
          </div>
        )}
      </Card>

      {/* Recruiter / Scheduled Interviews by Code */}
      <Card style={{ padding: 24 }}>
        <h4 style={{ margin: "0 0 8px" }}>Assigned Interviews (Attend with Code)</h4>
        <p className="muted" style={{ fontSize: 13, margin: "0 0 16px" }}>
          Interviews created by recruiters for you. Enter your code to start.
        </p>
        {interviews.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {interviews.map((inv) => (
              <div
                key={inv.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 14px",
                  background: "var(--surface)",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border-color)",
                }}
              >
                <div>
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 14 }}>
                    {inv.code}
                  </span>
                  <span className="muted" style={{ fontSize: 13, marginLeft: 10 }}>
                    {inv.jd.slice(0, 50)}…
                  </span>
                </div>
                <Link
                  href={`/interview?sessionId=${encodeURIComponent(inv.id)}`}
                  className="btn btn-primary"
                  style={{ fontSize: 12, padding: "4px 12px", minHeight: 28 }}
                >
                  Join
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="muted" style={{ fontSize: 13 }}>
            No pending recruiter codes assigned.
          </div>
        )}
      </Card>
    </main>
  );
}

export default Dashboard;
