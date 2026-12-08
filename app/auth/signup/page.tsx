import type { Metadata } from "next";
import { SignupForm } from "@/components/SignupForm";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Create Account — InterviewCoach AI",
  description: "Create an account to start practicing technical & behavioral mock interviews.",
};

export const dynamic = "force-dynamic";

export default function SignupPage() {
  return (
    <main
      className="page-enter max-content"
      style={{
        display: "flex",
        minHeight: "75vh",
        justifyContent: "center",
        alignItems: "center",
        padding: "40px 24px",
      }}
    >
      <Card
        className="card--elevated"
        style={{
          width: "100%",
          maxWidth: 460,
          padding: "36px 32px",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "var(--navy)",
              color: "var(--volt)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 20,
              fontWeight: 800,
              margin: "0 auto 12px",
              boxShadow: "0 0 16px var(--volt-glow)",
              border: "1px solid var(--volt)",
            }}
          >
            ⚡
          </div>
          <h2 style={{ margin: "0 0 6px", fontSize: 24 }}>Get Started Free</h2>
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>
            Start practicing AI mock interviews with instant voice scoring.
          </p>
        </div>

        <SignupForm />
      </Card>
    </main>
  );
}
