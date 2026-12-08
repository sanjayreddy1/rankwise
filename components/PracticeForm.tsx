"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Card } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { ResumeUploader } from "@/components/ResumeUploader";
import { z } from "zod";

const SAMPLE_JD = `Role: Senior Backend / Distributed Systems Engineer
Requirements:
- 5+ years experience building high-throughput distributed microservices in Go, Java, or Node.js.
- Strong proficiency in SQL database tuning, indexing strategies, and Redis caching.
- Deep understanding of event-driven architectures with Apache Kafka or RabbitMQ.
- Proven track record handling production incidents, observability with OpenTelemetry, and CI/CD pipelines.`;

const SAMPLE_RESUME = `Senior Software Engineer with 6 years building scalable web infrastructure.
- Designed and migrated monolithic payment service into event-driven microservices handling 25,000 RPS.
- Optimized PostgreSQL queries and partition keys, reducing p99 API latency from 450ms to 42ms.
- Built real-time telemetry dashboards using Prometheus, Grafana, and Jaeger tracing.
- Mentored 4 junior engineers on distributed systems fundamentals and clean architecture.`;

export function PracticeForm() {
  const [jd, setJd] = useState("");
  const [resume, setResume] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Auto-dismiss errors after 5 seconds
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  function loadSample() {
    setJd(SAMPLE_JD);
    setResume(SAMPLE_RESUME);
    setError(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = z
      .object({
        jd: z.string().trim().min(10, "Job description must be at least 10 characters").max(5000),
        resume: z.string().trim().min(10, "Resume must be at least 10 characters").max(20000),
      })
      .safeParse({ jd, resume });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please provide both a JD and resume.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/practice/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      if (res.ok) {
        const { sessionId } = (await res.json()) as { sessionId: string };
        window.location.assign(`/interview?sessionId=${encodeURIComponent(sessionId)}`);
      } else {
        const data = await res.json().catch(() => null);
        setError(
          (data?.error as { message?: string } | undefined)?.message ??
          "Could not generate personalized practice interview.",
        );
      }
    } catch {
      setError("Network failure: Could not start practice session.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-enter max-content" style={{ paddingTop: 36, paddingBottom: 64, maxWidth: 860 }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div className="badge badge-volt" style={{ marginBottom: 10 }}>
          🎯 Hyper-Personalized AI Practice
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 32 }}>Resume &amp; JD Tailored Interview</h1>
        <p className="muted" style={{ maxWidth: 600, margin: "0 auto" }}>
          Paste your target job description and your resume. Gemini AI will cross-examine your actual
          projects, probe technical gaps, and simulate your exact hiring manager round.
        </p>
      </div>

      <Card className="card--elevated" style={{ padding: 32 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <span className="uppercase-label">Candidate &amp; Role Input</span>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={loadSample}
            style={{ fontSize: 13, padding: "4px 12px", minHeight: 30 }}
          >
            📋 Autofill Sample JD &amp; Resume
          </button>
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

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Target JD */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <label className="uppercase-label" htmlFor="practice-jd">
                Target Job Description (JD)
              </label>
              <span className="text-12 muted">{jd.length} / 5000 chars</span>
            </div>
            <textarea
              id="practice-jd"
              className="input"
              rows={6}
              placeholder="Paste the full job posting, tech stack requirements, and qualifications..."
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              required
              style={{ lineHeight: 1.5 }}
            />
          </div>

          {/* Candidate Resume */}
          <ResumeUploader
            id="practice-resume"
            value={resume}
            onChange={setResume}
            label="Your Resume or Portfolio Summary (PDF / Text)"
            required
            placeholder="Paste your resume work history, bullet points, tech stack, and achievements, or drop your PDF above..."
          />

          <PrimaryButton
            type="submit"
            loading={loading}
            style={{ width: "100%", marginTop: 8, minHeight: 48, fontSize: 16 }}
          >
            Generate Customized AI Interview ➔
          </PrimaryButton>
        </form>
      </Card>
    </main>
  );
}

export default PracticeForm;
