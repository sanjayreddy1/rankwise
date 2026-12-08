"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { COLORS } from "@/lib/theme/tokens";

interface MicRecorderProps {
  disabled?: boolean;
  onTranscribe: (audio: File) => void;
}

export function MicRecorder({ disabled, onTranscribe }: MicRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const [recordSecs, setRecordSecs] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [barHeights, setBarHeights] = useState<number[]>(Array.from({ length: 36 }, () => 3));

  // Timer while recording
  useEffect(() => {
    if (!recording) {
      setRecordSecs(0);
      return;
    }
    const timer = setInterval(() => setRecordSecs((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  // Audio frequency visualization
  useEffect(() => {
    const stream = streamRef.current;
    if (!recording || !stream) return;

    let ctx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let raf = 0;

    const tick = (): void => {
      if (!analyser) return;
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      const heights = Array.from(data.slice(0, 36)).map((v) => Math.max(3, (v / 255) * 36));
      setBarHeights(heights);
      raf = requestAnimationFrame(tick);
    };

    (async () => {
      try {
        ctx = new AudioContext();
        await ctx.resume();
        const source = ctx.createMediaStreamSource(stream);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        raf = requestAnimationFrame(tick);
      } catch {
        // Fallback visualizer if Web Audio API fails
      }
    })();

    return () => {
      cancelAnimationFrame(raf);
      analyser = null;
      if (ctx) void ctx.close();
    };
  }, [recording]);

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state === "recording") {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function handleToggle(): Promise<void> {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }

    if (!("MediaRecorder" in window)) {
      setUnsupported(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;
      setUnsupported(false);
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const type = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunks, { type });
        onTranscribe(new File([blob], "answer.webm", { type }));
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
    } catch {
      setUnsupported(true);
      setRecording(false);
    }
  }

  const mins = Math.floor(recordSecs / 60);
  const secs = recordSecs % 60;

  return (
    <Card
      className={recording ? "card--highlight" : ""}
      style={{
        padding: "24px",
        background: recording ? "var(--surface-raised)" : "var(--surface)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 16,
        textAlign: "center",
        border: recording ? "2px solid var(--volt)" : "1px solid var(--border-color)",
        transition: "var(--transition)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 18 }}>🎙️</span>
          <span style={{ fontWeight: 700, fontSize: 14 }}>Whisper AI Voice Input</span>
        </div>
        {recording && (
          <span className="badge badge-rose" style={{ animation: "pulseGlow 1.5s infinite" }}>
            ● REC {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </span>
        )}
      </div>

      {unsupported && (
        <p className="input-error-message" style={{ margin: 0 }}>
          Microphone access not available or permission denied. You can type your answer above.
        </p>
      )}

      {/* Waveform Visualization */}
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          height: 48,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          padding: "8px 12px",
          borderRadius: "var(--radius-sm)",
          background: "var(--surface)",
          border: "1px solid var(--border-color)",
        }}
      >
        {barHeights.map((h, i) => (
          <div
            key={i}
            style={{
              width: 4,
              height: `${Math.max(4, h)}px`,
              background: recording ? COLORS.volt : "var(--border-color)",
              borderRadius: 2,
              transition: "height 0.08s ease",
            }}
          />
        ))}
      </div>

      {/* Record Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => void handleToggle()}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "12px 28px",
          borderRadius: "var(--radius-full)",
          background: recording ? "var(--rose)" : "var(--volt)",
          color: recording ? "#FFFFFF" : "#030D1E",
          fontWeight: 700,
          fontSize: 15,
          border: "none",
          cursor: disabled ? "not-allowed" : "pointer",
          boxShadow: recording
            ? "0 0 20px rgba(244, 63, 94, 0.4)"
            : "0 2px 14px rgba(212, 244, 0, 0.35)",
          transition: "var(--transition)",
        }}
      >
        <span style={{ fontSize: 16 }}>{recording ? "⏹" : "🎤"}</span>
        <span>{recording ? "Stop Recording & Transcribe" : "Click to Speak Answer"}</span>
      </button>

      <span className="text-12 muted">
        {recording
          ? "Speaking is automatically analyzed for WPM, pauses, and filler words."
          : "Audio is securely transcribed via Whisper AI into the answer field."}
      </span>
    </Card>
  );
}

export default MicRecorder;
