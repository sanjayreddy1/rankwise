"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

import { AttendCamera } from "@/components/AttendCamera";
import { AnswerArea } from "@/components/AnswerArea";
import { CodeRoundCard } from "@/components/CodeRoundCard";
import { QuestionCard } from "@/components/QuestionCard";
import { Timer } from "@/components/Timer";
import { Card } from "@/components/ui/Card";
import { fetchJson } from "@/lib/api/fetchJson";
import { parseSSEMessages } from "@/lib/api/sse";
import type { QuestionRecordSchema } from "@/schemas/session";
import type { VoiceMetricsRecord } from "@/lib/db/types";

type Status = "loading" | "asking" | "listening" | "evaluating" | "followup" | "done";

interface SessionData {
  sessionId: string;
  state: string;
  mode: string;
  question: QuestionRecordSchema | null;
  questionCount: number;
  jd: string | null;
  resume: string | null;
}

interface CodeResult {
  passRate: number;
  complexity: number;
  styleScore: number;
  output: string;
}

export function AiInterview({ sessionId }: { sessionId: string }) {
  const [status, setStatus] = useState<Status>("loading");
  const [mode, setMode] = useState("text");
  const [question, setQuestion] = useState<QuestionRecordSchema | null>(null);
  const [questionIndex, setQuestionIndex] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [jd, setJd] = useState<string | null>(null);
  const [resume, setResume] = useState<string | null>(null);
  const [followupText, setFollowupText] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [voiceMetrics, setVoiceMetrics] = useState<VoiceMetricsRecord | null>(null);
  const [codeResult, setCodeResult] = useState<CodeResult | null>(null);
  const [warnings, setWarnings] = useState(0);
  const [showWarningPopup, setShowWarningPopup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const warningsRef = useRef(0);
  const warningTimerRef = useRef<NodeJS.Timeout | null>(null);
  const playedRef = useRef("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Auto-dismiss errors after 5 seconds
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  /** Practice mode: play the question aloud via TTS (voice-based interviews). */
  async function speakQuestion(text: string): Promise<void> {
    if (!text || playedRef.current === text) return;
    playedRef.current = text;
    try {
      const res = await fetch(`/api/tts/speech?text=${encodeURIComponent(text)}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      await audio.play().catch(() => undefined);
    } catch {
      // TTS unavailable — text fallback
    }
  }

  const loadState = useCallback(async () => {
    const data = await fetchJson<SessionData>(`/api/interview/${sessionId}`);
    setMode(data.mode);
    setJd(data.jd);
    setResume(data.resume);
    setQuestion(data.question);
    if (data.questionCount) {
      setTotalQuestions(data.questionCount);
    }
    setStatus(data.state === "DONE" ? "done" : "asking");
    if (data.state === "ASKING" && data.mode === "practice" && data.question) {
      void speakQuestion(data.question.text);
    }
  }, [sessionId]);

  useEffect(() => {
    loadState().catch((e: unknown) =>
      setError(e instanceof Error ? e.message : "Failed to initialize interview session."),
    );
  }, [loadState]);

  const advance = useCallback(async () => {
    const res = await fetchJson<{ question: QuestionRecordSchema | null }>(
      `/api/interview/${sessionId}/next`,
      { method: "POST" },
    );
    if (res.question) {
      setQuestion(res.question);
      setQuestionIndex((prev) => prev + 1);
      setStatus("asking");
      if (mode === "practice") void speakQuestion(res.question.text);
    } else {
      setStatus("done");
      // Redirect to feedback report upon completion
      setTimeout(() => {
        window.location.assign(`/feedback/${encodeURIComponent(sessionId)}`);
      }, 1500);
    }
  }, [sessionId, mode]);

  function handleSkip(): void {
    void (async () => {
      setBusy(true);
      setError(null);
      try {
        await advance();
        setAnswerText("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to advance question.");
      } finally {
        setBusy(false);
      }
    })();
  }

  async function submitAnswer(text: string): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchJson<{ followup: boolean }>(`/api/interview/${sessionId}/answer`, {
        method: "POST",
        body: JSON.stringify({ text, metrics: voiceMetrics ?? undefined }),
      });
      setQuestion((prev) => (prev ? { ...prev, answer: text } : null));
      setVoiceMetrics(null);

      if (res.followup) {
        setStatus("followup");
        setFollowupText("");
        const streamRes = await fetch(`/api/interview/${sessionId}/followup`, { method: "POST" });
        if (!streamRes.ok) throw new Error(`Follow-up stream error (${streamRes.status})`);

        let q: QuestionRecordSchema = {
          text: "",
          code: false,
          tags: [],
          role: question?.role ?? "",
          level: question?.level ?? "",
          topic: question?.topic ?? "",
          difficulty: question?.difficulty ?? "",
          followups: [],
        };

        for await (const msg of parseSSEMessages(streamRes)) {
          const p = msg as { delta?: string; error?: string; message?: string };
          if (typeof p.delta === "string" && p.delta.length > 0) {
            q.text += p.delta;
            setFollowupText((t) => t + p.delta);
          }
          if (p.error) throw new Error(p.message ?? p.error);
        }

        if (q.text.trim().length === 0) throw new Error("The follow-up question was empty.");
        setQuestion(q);
        setStatus("asking");
        if (mode === "practice") void speakQuestion(q.text);
      } else {
        await advance();
        setAnswerText("");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submission failed");
      setStatus("asking");
    } finally {
      setBusy(false);
    }
  }

  function handleWarning(): void {
    const next = warningsRef.current + 1;
    warningsRef.current = next;
    setWarnings(next);
    setShowWarningPopup(true);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    warningTimerRef.current = setTimeout(() => {
      setShowWarningPopup(false);
    }, 5000);

    if (next >= 6) {
      window.alert("You crossed 5 attentiveness warnings — concluding this session.");
      setStatus("done");
      window.location.assign(`/feedback/${encodeURIComponent(sessionId)}`);
    }
  }

  async function handleRunCode(code: string, tests: string): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchJson<CodeResult>("/api/code/run", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          language: question?.language ?? "node",
          code,
          tests,
        }),
      });
      setCodeResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Code run failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleTranscribe(audio: File): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("sessionId", sessionId);
      form.append("audio", audio);
      const res = await fetchJson<{ text: string; metrics: VoiceMetricsRecord }>(
        "/api/audio/transcribe",
        {
          method: "POST",
          body: form,
        },
      );
      setVoiceMetrics(res.metrics);
      setAnswerText(res.text);
      setStatus("asking");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Audio transcription failed.");
    } finally {
      setBusy(false);
    }
  }

  const progressPct = Math.min(100, Math.round((questionIndex / totalQuestions) * 100));

  return (
    <>
      <main className="page-enter max-content" style={{ paddingTop: 32, paddingBottom: 64 }}>
      {/* Top Session Status Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "var(--navy)",
              color: "var(--volt)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
            }}
          >
            ⚡
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 18 }}>AI Mock Interview Session</h3>
            <div style={{ fontSize: 13, color: "var(--fg-muted)" }}>
              Question {questionIndex} of {totalQuestions} · {mode.toUpperCase()} MODE
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Timer running={status === "asking" && !busy} />
          <Link
            href="/dashboard"
            className="btn btn-ghost"
            style={{ fontSize: 13, padding: "6px 12px", minHeight: 32 }}
          >
            Exit Session
          </Link>
        </div>
      </div>

      {/* Progress Bar */}
      <div
        style={{
          height: 6,
          background: "var(--surface-border)",
          borderRadius: 3,
          overflow: "hidden",
          marginBottom: 24,
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progressPct}%`,
            background: "linear-gradient(90deg, var(--sky), var(--volt))",
            transition: "width 0.4s ease",
          }}
        />
      </div>

      {/* Job Description / Resume Context Pills if present */}
      {(jd || resume) && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: jd && resume ? "1fr 1fr" : "1fr",
            gap: 16,
            marginBottom: 20,
          }}
        >
          {jd && (
            <Card style={{ padding: "16px 20px" }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: "var(--fg-muted)", marginBottom: 4 }}>
                TARGET JOB DESCRIPTION
              </div>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                {jd.slice(0, 240)}
                {jd.length > 240 ? "…" : ""}
              </p>
            </Card>
          )}
          {resume && (
            <Card style={{ padding: "16px 20px" }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: "var(--fg-muted)", marginBottom: 4 }}>
                CANDIDATE RESUME SNAPSHOT
              </div>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                {resume.slice(0, 240)}
                {resume.length > 240 ? "…" : ""}
              </p>
            </Card>
          )}
        </div>
      )}

      {error && (
        <div
          className="input-error-message"
          style={{
            background: "rgba(244, 63, 94, 0.1)",
            padding: "12px 16px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid rgba(244, 63, 94, 0.3)",
            marginBottom: 20,
          }}
          role="alert"
        >
          <span>⚠️</span> {error}
        </div>
      )}

      {/* Loading state */}
      {status === "loading" && (
        <Card className="card--elevated" style={{ padding: 48, textAlign: "center" }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>⚡</div>
          <h3>Setting up your AI Interview Room...</h3>
          <p className="muted">Initializing questions, audio channels, and scoring rubrics.</p>
        </Card>
      )}

      {/* Active Question & Workspace */}
      {status === "asking" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <QuestionCard
            question={question}
            questionNumber={questionIndex}
            totalQuestions={totalQuestions}
          />

          {question?.code ? (
            <CodeRoundCard
              question={question}
              onRunCode={(code, tests) => void handleRunCode(code, tests)}
              result={codeResult}
              disabled={busy}
              busy={busy}
            />
          ) : (
            <AnswerArea
              answerText={answerText}
              setAnswerText={setAnswerText}
              isVoiceMode={mode === "voice" || mode === "attend"}
              onTranscribe={handleTranscribe}
              onSubmit={(text) => void submitAnswer(text)}
              onSkip={() => void handleSkip()}
              disabled={busy}
              busy={busy}
            />
          )}
        </div>
      )}

      {/* Follow-up Question Generating Stream */}
      {status === "followup" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Card className="card--highlight" style={{ padding: 28 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <span className="badge badge-volt">AI Follow-Up</span>
              <span style={{ fontSize: 13, color: "var(--fg-muted)" }}>Probing depth: 1</span>
            </div>
            <h3 style={{ margin: 0, fontSize: 19 }}>{followupText || "Generating follow-up question..."}</h3>
          </Card>
        </div>
      )}

      {/* Done State */}
      {status === "done" && (
        <Card className="card--elevated" style={{ padding: "48px 32px", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
          <h2>Interview Session Completed!</h2>
          <p className="muted" style={{ maxWidth: 480, margin: "0 auto 24px" }}>
            Great job! Gemini AI is finalizing your comprehensive scorecard, STAR metrics, and delivery breakdown.
          </p>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <Link
              href={`/feedback/${encodeURIComponent(sessionId)}`}
              className="btn btn-primary"
              style={{ padding: "12px 32px" }}
            >
              View Feedback Report →
            </Link>
          </div>
        </Card>
      )}
    </main>

      {/* Proctoring Camera Feed: Fixed directly to viewport bottom-left corner (outside .page-enter transform) */}
      {(mode === "attend" || mode === "voice") && status === "asking" && (
        <aside
          aria-label="Proctoring Camera Feed"
          style={{
            position: "fixed",
            bottom: 14,
            left: 14,
            width: 210,
            zIndex: 9999,
          }}
        >
          <AttendCamera onWarning={handleWarning} />
        </aside>
      )}

      {/* Top-right floating proctor alert toast (auto-dismisses after 5s) */}
      {(mode === "attend" || mode === "voice") &&
        status === "asking" &&
        warnings > 0 &&
        showWarningPopup && (
          <div
            role="alert"
            style={{
              position: "fixed",
              top: 16,
              right: 16,
              zIndex: 9999,
              background: "#ffffff",
              color: "#111827",
              border: "1px solid rgba(244, 63, 94, 0.35)",
              borderRadius: 10,
              padding: "10px 14px",
              fontSize: 13,
              fontWeight: 600,
              boxShadow: "0 10px 28px rgba(0, 0, 0, 0.25)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span>⚠️</span>
            <span>Proctor alert: Face not centered ({warnings}/5)</span>
          </div>
        )}
    </>
  );
}

export default AiInterview;
