"use client";

import { useEffect, useState } from "react";

export function Timer({ running }: { running: boolean }) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!running) return;
    const startedAt = Date.now() - elapsedMs;
    const timer = setInterval(() => setElapsedMs(Date.now() - startedAt), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const totalSecs = Math.floor(elapsedMs / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;

  // Visual status color
  const statusColor =
    totalSecs > 300 ? "var(--rose)" : totalSecs > 180 ? "var(--volt)" : "var(--emerald)";

  return (
    <div
      role="timer"
      aria-label="Elapsed response time"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "6px 14px",
        borderRadius: "var(--radius-full)",
        background: "var(--surface)",
        border: "1px solid var(--border-color)",
        fontSize: 13,
        fontWeight: 700,
        fontFamily: "var(--font-mono)",
        color: "var(--fg)",
        boxShadow: "var(--shadow-xs)",
      }}
    >
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: statusColor,
          boxShadow: running ? `0 0 8px ${statusColor}` : "none",
          animation: running ? "pulseGlow 2s infinite" : "none",
        }}
      />
      <span>
        {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
      </span>
      <span className="muted" style={{ fontSize: 11, fontWeight: 500 }}>
        elapsed
      </span>
    </div>
  );
}

export default Timer;
