"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { SignInForm } from "@/components/SignInForm";
import { AdminLoginForm } from "@/components/AdminLoginForm";

export default function LoginPage() {
  const [tab, setTab] = useState<"user" | "admin">("user");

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
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h2 style={{ margin: "0 0 6px", fontSize: 24 }}>Sign In to InterviewCoach</h2>
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>
            Select your account type to access your dashboard.
          </p>
        </div>

        {/* Tab switcher */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 6,
            padding: 4,
            background: "var(--surface-raised)",
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--border-color)",
            marginBottom: 24,
          }}
        >
          <button
            type="button"
            onClick={() => setTab("user")}
            style={{
              padding: "8px 12px",
              borderRadius: "var(--radius-sm)",
              border: "none",
              background: tab === "user" ? "var(--surface)" : "transparent",
              color: tab === "user" ? "var(--fg)" : "var(--fg-muted)",
              fontWeight: tab === "user" ? 700 : 500,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: tab === "user" ? "var(--shadow-xs)" : "none",
              transition: "var(--transition)",
            }}
          >
            👤 Candidate
          </button>
          <button
            type="button"
            onClick={() => setTab("admin")}
            style={{
              padding: "8px 12px",
              borderRadius: "var(--radius-sm)",
              border: "none",
              background: tab === "admin" ? "var(--surface)" : "transparent",
              color: tab === "admin" ? "var(--fg)" : "var(--fg-muted)",
              fontWeight: tab === "admin" ? 700 : 500,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: tab === "admin" ? "var(--shadow-xs)" : "none",
              transition: "var(--transition)",
            }}
          >
            💼 Recruiter / Admin
          </button>
        </div>

        {tab === "user" ? (
          <div>
            <SignInForm />
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: 16 }}>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                Enter the secret admin share code issued during recruiter registration.
              </p>
            </div>
            <AdminLoginForm />
          </div>
        )}
      </Card>
    </main>
  );
}
