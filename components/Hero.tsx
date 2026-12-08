"use client";

import Link from "next/link";

export function Hero() {
  return (
    <main className="page-enter" style={{ position: "relative", overflow: "hidden" }}>
      {/* Background Decorative Gradient Orbs */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: "-120px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "800px",
          height: "400px",
          background: "radial-gradient(circle, var(--volt-glow) 0%, rgba(168, 215, 247, 0.15) 50%, transparent 80%)",
          filter: "blur(60px)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      {/* Hero Section */}
      <section
        className="max-content"
        style={{
          paddingTop: "64px",
          paddingBottom: "64px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* Top Feature Pill */}
        <div
          className="badge badge-volt"
          style={{
            marginBottom: "24px",
            padding: "8px 18px",
            fontSize: "13px",
            fontWeight: 700,
            boxShadow: "0 2px 10px var(--volt-glow)",
          }}
        >
          ✨ Real-Time AI Coaching with Gemini &amp; Groq Whisper
        </div>

        {/* Headline */}
        <h1 style={{ maxWidth: 880, margin: "0 auto 20px" }}>
          Master Your Next Tech Interview with{" "}
          <span className="text-gradient">Real-Time AI Coaching</span>
        </h1>

        {/* Subhead */}
        <p
          className="muted"
          style={{
            maxWidth: 680,
            fontSize: "18px",
            lineHeight: 1.6,
            margin: "0 auto 36px",
          }}
        >
          Practice technical coding, system design, and behavioral interviews with instant speech
          analytics, STAR methodology scoring, and intelligent follow-up questioning.
        </p>

        {/* CTAs */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "14px",
            justifyContent: "center",
            marginBottom: "56px",
          }}
        >
          <Link
            href="/setup"
            className="btn btn-primary"
            style={{
              padding: "14px 32px",
              fontSize: "16px",
              minHeight: "50px",
            }}
          >
            Start Mock Interview ⚡
          </Link>
          <Link
            href="/interview"
            className="btn btn-secondary"
            style={{
              padding: "14px 28px",
              fontSize: "15px",
              minHeight: "50px",
            }}
          >
            Enter Interview Code
          </Link>
          <Link
            href="/auth/signin"
            className="btn btn-ghost"
            style={{
              padding: "14px 24px",
              fontSize: "15px",
              minHeight: "50px",
            }}
          >
            Sign In →
          </Link>
        </div>

        {/* Live Interactive Preview Card */}
        <div
          className="card card--elevated"
          style={{
            width: "100%",
            maxWidth: 920,
            margin: "0 auto",
            textAlign: "left",
            border: "1px solid var(--border-color)",
            padding: 0,
            overflow: "hidden",
          }}
        >
          {/* Mock Browser Header */}
          <div
            style={{
              background: "var(--surface-raised)",
              padding: "12px 20px",
              borderBottom: "1px solid var(--border-color)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#F43F5E" }} />
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#F59E0B" }} />
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#10B981" }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--fg-muted)", marginLeft: 8 }}>
                Live Session #4829 · Senior Fullstack Engineer Round
              </span>
            </div>
            <span className="badge badge-volt">● AI Interviewer Active</span>
          </div>

          <div style={{ padding: "28px" }}>
            {/* Question Box */}
            <div
              style={{
                background: "var(--surface-raised)",
                borderLeft: "4px solid var(--volt)",
                borderRadius: "0 var(--radius-sm) var(--radius-sm) 0",
                padding: "16px 20px",
                marginBottom: 20,
              }}
            >
              <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 6 }}>
                <span className="badge badge-sky">Behavioral &amp; Systems</span>
                <span style={{ fontSize: 13, color: "var(--fg-muted)" }}>Question 2 of 5</span>
              </div>
              <h4 style={{ margin: 0, fontSize: 17 }}>
                &ldquo;Can you describe a production outage you investigated under pressure? How did you isolate root cause and communicate with stakeholders?&rdquo;
              </h4>
            </div>

            {/* Answer Analysis Simulation */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 16,
              }}
            >
              {/* STAR Breakdown */}
              <div className="card-body">
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--fg-muted)", marginBottom: 12 }}>
                  STAR METHOD COMPLIANCE
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    { label: "Situation", score: 95, color: "var(--emerald)" },
                    { label: "Task", score: 90, color: "var(--emerald)" },
                    { label: "Action", score: 96, color: "var(--volt)" },
                    { label: "Result", score: 88, color: "var(--sky)" },
                  ].map((item) => (
                    <div key={item.label}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                        <span>{item.label}</span>
                        <span>{item.score}%</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 3, background: "var(--border-color)", overflow: "hidden" }}>
                        <div style={{ width: `${item.score}%`, height: "100%", background: item.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Delivery Analytics */}
              <div className="card-body">
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--fg-muted)", marginBottom: 12 }}>
                  VOICE &amp; CADENCE ANALYSIS
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div style={{ padding: "8px 12px", background: "var(--surface)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-color)" }}>
                    <div className="text-12 muted">Speaking Pace</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "var(--emerald)" }}>138 WPM</div>
                    <div className="text-12 muted">Ideal range</div>
                  </div>
                  <div style={{ padding: "8px 12px", background: "var(--surface)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-color)" }}>
                    <div className="text-12 muted">Filler Words</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "var(--emerald)" }}>1 (0.8%)</div>
                    <div className="text-12 muted">Very low</div>
                  </div>
                  <div style={{ padding: "8px 12px", background: "var(--surface)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-color)" }}>
                    <div className="text-12 muted">Eye Focus</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "var(--volt)" }}>98% on Screen</div>
                    <div className="text-12 muted">Camera verified</div>
                  </div>
                  <div style={{ padding: "8px 12px", background: "var(--surface)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-color)" }}>
                    <div className="text-12 muted">Current Score</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "var(--volt)" }}>9.4 / 10</div>
                    <div className="text-12 muted">Strong Hire</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 20,
            marginTop: 64,
            width: "100%",
            textAlign: "left",
          }}
        >
          <div className="card card--interactive">
            <div style={{ fontSize: 28, marginBottom: 12 }}>🎙️</div>
            <h3>Voice &amp; Audio Intelligence</h3>
            <p className="muted" style={{ margin: 0 }}>
              Speak naturally. Groq Whisper transcribes speech instantly, while speech analytics measure your pace, pause frequency, and filler words.
            </p>
          </div>

          <div className="card card--interactive">
            <div style={{ fontSize: 28, marginBottom: 12 }}>💻</div>
            <h3>Integrated Code Environment</h3>
            <p className="muted" style={{ margin: 0 }}>
              Solve algorithmic problems in C, C++, Java, or Python. Automated test runners evaluate correctness, time complexity, and coding style.
            </p>
          </div>

          <div className="card card--interactive">
            <div style={{ fontSize: 28, marginBottom: 12 }}>🎯</div>
            <h3>Adaptive Follow-Ups</h3>
            <p className="muted" style={{ margin: 0 }}>
              Just like a real interviewer, our Gemini AI detects gaps in your explanation and asks targeted follow-up questions to test deep understanding.
            </p>
          </div>

          <div className="card card--interactive">
            <div style={{ fontSize: 28, marginBottom: 12 }}>📈</div>
            <h3>Analytics &amp; ATS Matching</h3>
            <p className="muted" style={{ margin: 0 }}>
              Track score progression over time, pinpoint weak technical topics, or upload your resume against a job description for instant ATS readiness.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Hero;
