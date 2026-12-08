"use client";

import { useEffect, useState } from "react";
import { MicRecorder } from "@/components/MicRecorder";
import { Card } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";

interface AnswerAreaProps {
  answerText: string;
  setAnswerText: (value: string) => void;
  isVoiceMode: boolean;
  onTranscribe: (audio: File) => void;
  onSubmit: (text: string) => void;
  onSkip: () => void;
  disabled: boolean;
  busy: boolean;
}

export function AnswerArea({
  answerText,
  setAnswerText,
  isVoiceMode,
  onTranscribe,
  onSubmit,
  onSkip,
  disabled,
  busy,
}: AnswerAreaProps) {
  const [showStarGuide, setShowStarGuide] = useState(false);

  // Keyboard shortcut Ctrl/Cmd + Enter to submit
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        if (!disabled && !busy && answerText.trim().length > 0) {
          e.preventDefault();
          onSubmit(answerText);
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [answerText, disabled, busy, onSubmit]);

  const wordCount = answerText.trim().length > 0 ? answerText.trim().split(/\s+/).length : 0;
  const charCount = answerText.length;

  return (
    <Card className="card--elevated" style={{ padding: "28px" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <h4 style={{ margin: 0 }}>Your Response</h4>
          <span className="badge badge-sky">{isVoiceMode ? "Voice or Text" : "Written Response"}</span>
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setShowStarGuide(!showStarGuide)}
          style={{ fontSize: 13, padding: "4px 10px", minHeight: 32 }}
        >
          {showStarGuide ? "✕ Hide STAR Tips" : "💡 STAR Answering Guide"}
        </button>
      </div>

      {/* STAR Answering Guide Callout */}
      {showStarGuide && (
        <div
          style={{
            background: "var(--surface-raised)",
            border: "1px solid var(--volt)",
            borderRadius: "var(--radius-sm)",
            padding: "16px",
            marginBottom: 16,
            fontSize: 13,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 8, color: "var(--fg)" }}>
            ⚡ Framework for High-Scoring Behavioral &amp; Tech Answers:
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 12,
            }}
          >
            <div>
              <strong>S - Situation:</strong> Context, scale, system constraints, business stakes.
            </div>
            <div>
              <strong>T - Task:</strong> The specific obstacle or responsibility assigned to you.
            </div>
            <div>
              <strong>A - Action:</strong> Engineering choices made, trade-offs weighed, teamwork.
            </div>
            <div>
              <strong>R - Result:</strong> Metrics, latency reduction, reliability boost, post-mortem.
            </div>
          </div>
        </div>
      )}

      {/* Voice Recorder Integration */}
      {isVoiceMode && (
        <div style={{ marginBottom: 16 }}>
          <MicRecorder disabled={disabled || busy} onTranscribe={onTranscribe} />
        </div>
      )}

      {/* Answer Text Area */}
      <div style={{ position: "relative" }}>
        <textarea
          className="input"
          rows={8}
          placeholder={
            isVoiceMode
              ? "Transcribed voice answers will appear here automatically. You can also type or edit anytime..."
              : "Structure your answer with clear rationale, technical decisions, and trade-offs..."
          }
          value={answerText}
          onChange={(e) => setAnswerText(e.target.value)}
          disabled={disabled || busy}
          aria-label="Your response text"
          style={{
            minHeight: 180,
            resize: "vertical",
            fontFamily: "var(--font-main)",
            lineHeight: 1.6,
          }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 8,
            fontSize: 12,
            color: "var(--fg-muted)",
          }}
        >
          <span>
            {wordCount} words · {charCount} characters
          </span>
          <span className="muted">Shortcut: ⌘/Ctrl + Enter to submit</span>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 20,
          paddingTop: 16,
          borderTop: "1px solid var(--border-color)",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <SecondaryButton
          disabled={disabled || busy}
          onClick={onSkip}
          style={{ fontSize: 14 }}
        >
          Skip Question ⏭
        </SecondaryButton>

        <PrimaryButton
          disabled={disabled || busy || answerText.trim().length === 0}
          loading={busy}
          onClick={() => onSubmit(answerText)}
          style={{ minWidth: 160 }}
        >
          Submit Answer ➔
        </PrimaryButton>
      </div>
    </Card>
  );
}

export default AnswerArea;
