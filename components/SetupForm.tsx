"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Card } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { ResumeUploader } from "@/components/ResumeUploader";
import {
  DIFFICULTIES,
  LEVELS,
  MODES,
  ROLES,
  setupSchema,
  type Difficulty,
  type Level,
  type Mode,
  type Role,
} from "@/schemas/session";

interface SetupFormState {
  role: Role;
  level: Level;
  topic: string;
  difficulty: Difficulty;
  rounds: number;
  followupDepth: number;
  mode: Mode;
}

const INITIAL_FORM: SetupFormState = {
  role: "fullstack",
  level: "mid",
  topic: "Fullstack Architecture & System Design",
  difficulty: "medium",
  rounds: 5,
  followupDepth: 1,
  mode: "text",
};

const SUGGESTED_TOPICS = [
  "System Design & Scalability",
  "React & Modern Frontend",
  "Distributed Caching & Redis",
  "Database Indexing & SQL Tuning",
  "REST & GraphQL API Design",
  "Microservices & Event Sourcing",
  "Behavioral & Engineering Leadership",
];

export function SetupForm() {
  const [form, setForm] = useState<SetupFormState>(INITIAL_FORM);
  const [resume, setResume] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Auto-dismiss errors after 5 seconds
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  function update<K extends keyof SetupFormState>(key: K, value: SetupFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = setupSchema.safeParse({
      role: form.role,
      level: form.level,
      topic: form.topic.trim(),
      difficulty: form.difficulty,
      rounds: Number(form.rounds),
      followupDepth: Number(form.followupDepth),
      mode: form.mode,
      resume: resume.trim() ? resume.trim() : undefined,
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(issue ? `${issue.path.join(".")}: ${issue.message}` : "Invalid configuration");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(
          (data?.error as { message?: string } | undefined)?.message ??
          "Could not start the interview. Please try again.",
        );
      } else {
        const { sessionId } = (await res.json()) as { sessionId: string };
        window.location.assign(`/interview?sessionId=${encodeURIComponent(sessionId)}`);
      }
    } catch {
      setError("Network error: Could not reach the interview server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="card--elevated" style={{ padding: "32px", maxWidth: 760, margin: "0 auto" }}>
      <div style={{ marginBottom: 24, textAlign: "center" }}>
        <div className="badge badge-volt" style={{ marginBottom: 12 }}>
          ⚡ AI Interview Configuration
        </div>
        <h2 style={{ margin: "0 0 8px" }}>Configure Your Mock Session</h2>
        <p className="muted" style={{ margin: 0 }}>
          Tailor questions, difficulty, and delivery mode to mirror your upcoming tech screen.
        </p>
      </div>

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

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {/* Step 1: Role & Experience Level */}
        <div>
          <label className="uppercase-label" style={{ marginBottom: 10 }}>
            Target Engineering Role
          </label>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
              gap: 8,
            }}
          >
            {ROLES.map((r) => {
              const selected = form.role === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => update("role", r)}
                  style={{
                    padding: "10px 8px",
                    borderRadius: "var(--radius-sm)",
                    border: selected ? "2px solid var(--volt)" : "1px solid var(--border-color)",
                    background: selected ? "var(--surface-raised)" : "var(--surface)",
                    color: "var(--fg)",
                    fontWeight: selected ? 700 : 500,
                    cursor: "pointer",
                    textTransform: "capitalize",
                    transition: "var(--transition)",
                    fontSize: 14,
                    textAlign: "center",
                  }}
                >
                  {r}
                </button>
              );
            })}
          </div>
        </div>

        {/* Experience Level */}
        <div>
          <label className="uppercase-label" style={{ marginBottom: 10 }}>
            Seniority Level
          </label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {LEVELS.map((lvl) => {
              const selected = form.level === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => update("level", lvl)}
                  style={{
                    flex: 1,
                    minWidth: 80,
                    padding: "8px 14px",
                    borderRadius: "var(--radius-full)",
                    border: selected ? "2px solid var(--volt)" : "1px solid var(--border-color)",
                    background: selected ? "var(--volt)" : "transparent",
                    color: selected ? "#030D1E" : "var(--fg)",
                    fontWeight: 700,
                    cursor: "pointer",
                    textTransform: "capitalize",
                    transition: "var(--transition)",
                    fontSize: 13,
                  }}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Interview Topic */}
        <div>
          <label className="uppercase-label" htmlFor="topic-input" style={{ marginBottom: 8 }}>
            Interview Topic or Focus Area
          </label>
          <input
            id="topic-input"
            className="input"
            placeholder="e.g. System Design, JavaScript Event Loop, GraphQL"
            value={form.topic}
            onChange={(e) => update("topic", e.target.value)}
            required
            maxLength={80}
            style={{ marginBottom: 10 }}
          />

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <span className="text-12 muted">Quick select:</span>
            {SUGGESTED_TOPICS.map((suggested) => (
              <button
                key={suggested}
                type="button"
                onClick={() => update("topic", suggested)}
                className="badge"
                style={{
                  cursor: "pointer",
                  fontSize: 11,
                  background: form.topic === suggested ? "var(--volt)" : "var(--surface)",
                  color: form.topic === suggested ? "#030D1E" : "var(--fg-muted)",
                }}
              >
                {suggested}
              </button>
            ))}
          </div>
        </div>

        {/* Step 3: Difficulty & Rounds Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {/* Difficulty */}
          <div>
            <label className="uppercase-label" style={{ marginBottom: 8 }}>
              Question Difficulty
            </label>
            <select
              className="input"
              value={form.difficulty}
              onChange={(e) => update("difficulty", e.target.value as Difficulty)}
              style={{ cursor: "pointer" }}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {/* Rounds */}
          <div>
            <label className="uppercase-label" style={{ marginBottom: 8 }}>
              Rounds / Questions ({form.rounds})
            </label>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={form.rounds}
              onChange={(e) => update("rounds", parseInt(e.target.value, 10))}
              style={{ width: "100%", accentColor: "var(--volt)", marginTop: 12 }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }} className="muted">
              <span>1 Question (Quick)</span>
              <span>10 Questions (Full Mock)</span>
            </div>
          </div>
        </div>

        {/* Followup Depth */}
        <div>
          <label className="uppercase-label" style={{ marginBottom: 8 }}>
            AI Follow-Up Depth (Probing Questions)
          </label>
          <div style={{ display: "flex", gap: 10 }}>
            {[
              { depth: 0, label: "0 · No Follow-ups" },
              { depth: 1, label: "1 · Standard Follow-up" },
              { depth: 2, label: "2 · Deep Probe" },
              { depth: 3, label: "3 · Rigorous FAANG" },
            ].map((f) => (
              <button
                key={f.depth}
                type="button"
                onClick={() => update("followupDepth", f.depth)}
                style={{
                  flex: 1,
                  padding: "8px 10px",
                  borderRadius: "var(--radius-sm)",
                  border:
                    form.followupDepth === f.depth
                      ? "2px solid var(--volt)"
                      : "1px solid var(--border-color)",
                  background:
                    form.followupDepth === f.depth
                      ? "var(--surface-raised)"
                      : "var(--surface)",
                  color: "var(--fg)",
                  fontWeight: form.followupDepth === f.depth ? 700 : 500,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Step 4: Mode Selection (Text vs Voice) */}
        <div>
          <label className="uppercase-label" style={{ marginBottom: 8 }}>
            Interview Delivery Mode
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div
              className={`card ${form.mode === "text" ? "card--highlight" : ""}`}
              onClick={() => update("mode", "text")}
              style={{
                cursor: "pointer",
                padding: "16px",
                borderRadius: "var(--radius-sm)",
                display: "flex",
                gap: 12,
                alignItems: "flex-start",
              }}
            >
              <div style={{ fontSize: 24 }}>💬</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>Interactive Text</div>
                <div className="text-12 muted">
                  Type your answers with markdown support. Ideal for quiet environments.
                </div>
              </div>
            </div>

            <div
              className={`card ${form.mode === "voice" ? "card--highlight" : ""}`}
              onClick={() => update("mode", "voice")}
              style={{
                cursor: "pointer",
                padding: "16px",
                borderRadius: "var(--radius-sm)",
                display: "flex",
                gap: 12,
                alignItems: "flex-start",
              }}
            >
              <div style={{ fontSize: 24 }}>🎙️</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>
                  Voice &amp; Attentive AI
                </div>
                <div className="text-12 muted">
                  Speak aloud with Whisper AI transcription and face attentiveness tracking.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Optional Resume Upload for Personalized Questions */}
        <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: 16 }}>
          <ResumeUploader
            id="setup-resume"
            value={resume}
            onChange={setResume}
            label="Optional Resume / CV (PDF or Text) for Tailored Questions"
            compact
            placeholder="Paste your resume or drop a PDF here so the AI asks targeted questions based on your background..."
          />
        </div>

        {/* Submit */}
        <PrimaryButton
          type="submit"
          loading={loading}
          style={{
            width: "100%",
            marginTop: 8,
            minHeight: 48,
            fontSize: 16,
          }}
        >
          Launch Interview Session ({form.rounds} Questions) →
        </PrimaryButton>
      </form>
    </Card>
  );
}

export default SetupForm;
