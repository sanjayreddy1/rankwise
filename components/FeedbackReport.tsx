"use client";

import type { AnswerEval, Session } from "@prisma/client";
import Link from "next/link";
import { useState } from "react";

import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { aggregateScore, sessionAccuracy } from "@/lib/eval/scoring";
import type { SessionFeedbackResult } from "@/lib/gemini/feedback";
import type { VoiceMetricsRecord } from "@/lib/db/types";

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

function asMetrics(e: AnswerEval): VoiceMetricsRecord | null {
  return e.metrics ? (e.metrics as unknown as VoiceMetricsRecord) : null;
}

interface FeedbackReportProps {
  session: Session;
  evals: AnswerEval[];
  sessionFeedback: SessionFeedbackResult;
}

export function FeedbackReport({ session, evals, sessionFeedback }: FeedbackReportProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const avgScore = aggregateScore(evals);
  const accuracy = sessionAccuracy(evals);

  const avgWpm =
    evals.length === 0
      ? 0
      : Math.round(evals.reduce((s, e) => s + (asMetrics(e)?.wordsPerMinute ?? 0), 0) / evals.length);
  const avgPauses =
    evals.length === 0 ? 0 : evals.reduce((s, e) => s + (asMetrics(e)?.pauses ?? 0), 0) / evals.length;
  const avgFillers =
    evals.length === 0
      ? 0
      : Math.round(
          evals.reduce((s, e) => s + (asMetrics(e)?.fillerWords.length ?? 0), 0) / evals.length,
        );
  const avgFillerRate =
    evals.length === 0
      ? 0
      : Math.round(
          (evals.reduce((s, e) => s + (asMetrics(e)?.fillerRate ?? 0), 0) / evals.length) * 100,
        );

  const recommendation =
    avgScore >= 8.5
      ? { label: "Strong Hire Recommendation", badge: "badge-emerald" }
      : avgScore >= 7
        ? { label: "Hire Recommendation", badge: "badge-volt" }
        : avgScore >= 5.5
          ? { label: "Borderline / Needs Polish", badge: "badge-sky" }
          : { label: "Needs Practice Before Real Screen", badge: "badge-rose" };

  return (
    <main className="page-enter max-content" style={{ paddingTop: 36, paddingBottom: 64 }}>
      {/* Top Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 28,
        }}
      >
        <div>
          <div className="badge badge-volt" style={{ marginBottom: 6 }}>
            Comprehensive AI Evaluation
          </div>
          <h1 style={{ margin: 0, fontSize: 32 }}>Mock Interview Scorecard</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {session.role?.toUpperCase()} · {session.topic} ({session.difficulty?.toUpperCase()})
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <Link href="/dashboard" className="btn btn-secondary">
            ← Dashboard
          </Link>
          <Link href="/setup" className="btn btn-primary">
            Start Another Mock ➔
          </Link>
        </div>
      </div>

      {/* Hero Score & Executive Summary Card */}
      <Card
        className="card--elevated"
        style={{
          padding: 32,
          marginBottom: 24,
          background: "linear-gradient(135deg, var(--surface) 0%, var(--surface-raised) 100%)",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 24,
            alignItems: "center",
          }}
        >
          <div>
            <div className="uppercase-label" style={{ marginBottom: 4 }}>
              Aggregate Score
            </div>
            <div style={{ fontSize: 44, fontWeight: 800, color: "var(--volt)", lineHeight: 1 }}>
              {avgScore}{" "}
              <span style={{ fontSize: 20, color: "var(--fg-muted)", fontWeight: 500 }}>/ 10</span>
            </div>
            <div style={{ marginTop: 12 }}>
              <span className={`badge ${recommendation.badge}`} style={{ fontSize: 13, padding: "6px 14px" }}>
                {recommendation.label}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
              padding: 16,
              background: "var(--surface)",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-color)",
            }}
          >
            <div>
              <div className="text-12 muted">Passing Accuracy</div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{accuracy}%</div>
            </div>
            <div>
              <div className="text-12 muted">Questions Answered</div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{evals.length}</div>
            </div>
            <div>
              <div className="text-12 muted">Avg Speaking Pace</div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{avgWpm} WPM</div>
            </div>
            <div>
              <div className="text-12 muted">Filler Word Rate</div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{avgFillerRate}%</div>
            </div>
          </div>
        </div>
      </Card>

      {/* AI Synthesis: Strengths & Improvement Plan */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 20,
          marginBottom: 28,
        }}
      >
        {/* Strengths */}
        <Card style={{ padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <span style={{ fontSize: 20 }}>💪</span>
            <h4 style={{ margin: 0 }}>Core Demonstrated Strengths</h4>
          </div>
          {sessionFeedback.strengths.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>
              {sessionFeedback.strengths.map((s) => (
                <li key={s} style={{ fontSize: 14 }}>
                  {s}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Clear communication and technical vocabulary demonstrated.
            </p>
          )}
        </Card>

        {/* Growth Areas & Action Plan */}
        <Card style={{ padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <span style={{ fontSize: 20 }}>🚀</span>
            <h4 style={{ margin: 0 }}>Tailored Improvement Roadmap</h4>
          </div>
          {sessionFeedback.plan.length > 0 ? (
            <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>
              {sessionFeedback.plan.map((p) => (
                <li key={p} style={{ fontSize: 14 }}>
                  {p}
                </li>
              ))}
            </ol>
          ) : (
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Refine STAR structuring by detailing quantifiable metrics in results.
            </p>
          )}
        </Card>
      </div>

      {/* Detailed Question-by-Question Breakdown */}
      <h3 style={{ marginBottom: 16 }}>Question-by-Question Deep Dive</h3>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {evals.map((e, idx) => {
          const metrics = asMetrics(e);
          const strengths = asStringArray(e.strengths);
          const improvements = asStringArray(e.improvements);
          const rubricUsed = asStringArray(e.rubricUsed);
          const isExpanded = expandedIndex === idx;

          return (
            <Card
              key={e.id}
              className={`card--elevated ${e.score >= 7 ? "card--highlight" : ""}`}
              style={{ padding: 0, overflow: "hidden" }}
            >
              {/* Accordion Header */}
              <div
                onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                style={{
                  padding: "20px 24px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  cursor: "pointer",
                  background: isExpanded ? "var(--surface-raised)" : "var(--surface)",
                  borderBottom: isExpanded ? "1px solid var(--border-color)" : "none",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, paddingRight: 16 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "50%",
                      background: "var(--navy)",
                      color: "var(--volt)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {idx + 1}
                  </div>
                  <h4 style={{ margin: 0, fontSize: 16, lineHeight: 1.4 }}>{e.questionText}</h4>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
                  <span
                    className={`badge ${e.score >= 8 ? "badge-emerald" : e.score >= 6 ? "badge-volt" : "badge-rose"}`}
                    style={{ fontSize: 13, padding: "4px 12px" }}
                  >
                    {e.score} / 10
                  </span>
                  <span style={{ fontSize: 18, color: "var(--fg-muted)" }}>
                    {isExpanded ? "▾" : "▸"}
                  </span>
                </div>
              </div>

              {/* Accordion Details */}
              {isExpanded && (
                <div style={{ padding: "24px" }}>
                  {/* Candidate Answer Transcript */}
                  <div style={{ marginBottom: 20 }}>
                    <div className="uppercase-label" style={{ marginBottom: 6 }}>
                      Your Response
                    </div>
                    <div
                      style={{
                        padding: "14px 18px",
                        borderRadius: "var(--radius-sm)",
                        background: "var(--surface-raised)",
                        border: "1px solid var(--border-color)",
                        fontSize: 14,
                        lineHeight: 1.6,
                      }}
                    >
                      {e.answerText || "(No verbal or written answer recorded)"}
                    </div>
                  </div>

                  {/* AI Justification */}
                  <div style={{ marginBottom: 20 }}>
                    <div className="uppercase-label" style={{ marginBottom: 6 }}>
                      Evaluation &amp; Justification
                    </div>
                    <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>{e.justification}</p>
                  </div>

                  {/* Voice / Cadence metrics if recorded */}
                  {metrics && (
                    <div
                      style={{
                        display: "flex",
                        gap: 16,
                        flexWrap: "wrap",
                        padding: "10px 16px",
                        background: "var(--surface-raised)",
                        borderRadius: "var(--radius-sm)",
                        marginBottom: 16,
                        fontSize: 12,
                        color: "var(--fg-muted)",
                      }}
                    >
                      <span>🗣 {metrics.wordsPerMinute} Words/Min</span>
                      <span>⏸ {metrics.pauses} Pauses</span>
                      <span>⚠️ {metrics.fillerWords.length} Filler Words</span>
                      {e.star && <span>⭐ STAR Rating: {e.star}</span>}
                    </div>
                  )}

                  {/* Strengths & Improvements Columns */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                      gap: 16,
                      marginTop: 16,
                    }}
                  >
                    {strengths.length > 0 && (
                      <div
                        style={{
                          padding: "14px",
                          borderRadius: "var(--radius-sm)",
                          background: "rgba(16, 185, 129, 0.06)",
                          border: "1px solid rgba(16, 185, 129, 0.2)",
                        }}
                      >
                        <h5 style={{ margin: "0 0 8px", color: "var(--emerald)" }}>Strengths</h5>
                        <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13 }}>
                          {strengths.map((s) => (
                            <li key={s}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {improvements.length > 0 && (
                      <div
                        style={{
                          padding: "14px",
                          borderRadius: "var(--radius-sm)",
                          background: "rgba(244, 63, 94, 0.06)",
                          border: "1px solid rgba(244, 63, 94, 0.2)",
                        }}
                      >
                        <h5 style={{ margin: "0 0 8px", color: "var(--rose)" }}>
                          Opportunities for Growth
                        </h5>
                        <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13 }}>
                          {improvements.map((s) => (
                            <li key={s}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Rubric criteria */}
                  {rubricUsed.length > 0 && (
                    <div style={{ marginTop: 16, fontSize: 12 }} className="muted">
                      <strong>Rubric criteria assessed:</strong> {rubricUsed.join(" · ")}
                    </div>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </main>
  );
}

export default FeedbackReport;
