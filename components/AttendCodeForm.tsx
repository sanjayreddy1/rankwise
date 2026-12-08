"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { z } from "zod";

export function AttendCodeForm({ initialCode = "" }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Auto-dismiss errors after 5 seconds
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = z.string().trim().min(3, "Enter a valid code").max(32).safeParse(code);
    if (!parsed.success) {
      setError("Please enter the unique interview code provided by your recruiter.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/attend?code=${encodeURIComponent(code.trim())}`);
      const data = await res.json().catch(() => null);
      if (res.ok) {
        window.location.assign(`/interview?sessionId=${encodeURIComponent(data.sessionId as string)}`);
      } else {
        setError(
          (data?.error as { message?: string } | undefined)?.message ??
            "Invalid or expired interview code.",
        );
      }
    } catch {
      setError("Could not verify the interview code. Please check your network.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="page-enter max-content"
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "75vh",
        padding: "40px 24px",
      }}
    >
      <Card
        className="card--elevated"
        style={{
          width: "100%",
          maxWidth: 460,
          padding: "36px 32px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: "var(--navy)",
            color: "var(--volt)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
            margin: "0 auto 16px",
            border: "1.5px solid var(--volt)",
            boxShadow: "0 0 16px var(--volt-glow)",
          }}
        >
          🔑
        </div>

        <h2 style={{ margin: "0 0 8px", fontSize: 24 }}>Attend Scheduled Interview</h2>
        <p className="muted" style={{ fontSize: 14, margin: "0 0 24px" }}>
          Enter the unique 8-character interview access code delivered to your email by your interviewer.
        </p>

        {error && (
          <div
            className="input-error-message"
            style={{
              background: "rgba(244, 63, 94, 0.1)",
              padding: "10px 14px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid rgba(244, 63, 94, 0.3)",
              marginBottom: 20,
              fontSize: 13,
              textAlign: "left",
            }}
            role="alert"
          >
            <span>⚠️</span> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <input
              id="attend-code"
              className="input"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. A9B2X7K1"
              required
              autoFocus
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 20,
                fontWeight: 700,
                textAlign: "center",
                letterSpacing: "0.2em",
                padding: "14px 16px",
              }}
            />
          </div>

          <PrimaryButton
            type="submit"
            loading={loading}
            style={{ width: "100%", minHeight: 46, fontSize: 15 }}
          >
            Enter Interview Room →
          </PrimaryButton>

          <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>
            Don&apos;t have a code?{" "}
            <Link href="/setup" className="link">
              Start a self-guided mock session
            </Link>
          </div>
        </form>
      </Card>
    </main>
  );
}

export default AttendCodeForm;
