"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { z } from "zod";

import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PasswordField } from "@/components/ui/PasswordField";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { signupSchema } from "@/schemas/user";

type SignupStep = 1 | 2;

export function SignupForm() {
  const [step, setStep] = useState<SignupStep>(1);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const [otp, setOtp] = useState("");
  const [shareCode, setShareCode] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState<string | null>(null);

  // Auto-dismiss errors and resend messages after 5 seconds
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!resendMsg) return;
    const timer = setTimeout(() => setResendMsg(null), 5000);
    return () => clearTimeout(timer);
  }, [resendMsg]);

  async function handleResendOtp() {
    setResending(true);
    setResendMsg(null);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        sent?: boolean;
        devOtp?: string;
        error?: { message?: string };
      };
      if (res.ok) {
        if (data?.devOtp) {
          setOtp(data.devOtp);
          setResendMsg(`Code generated: ${data.devOtp}`);
        } else {
          setResendMsg("Fresh code dispatched to your email!");
        }
      } else {
        setResendMsg(data?.error?.message ?? "Could not resend code");
      }
    } catch {
      setResendMsg("Network error resending code");
    } finally {
      setResending(false);
    }
  }

  async function handleStep1(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = signupSchema.safeParse({ email, name, password, role });
    if (!parsed.success) {
      setError("Please ensure all fields are filled. Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError((data?.error as { message?: string } | undefined)?.message ?? "Could not create account");
      } else {
        const data = (await res.json().catch(() => null)) as {
          role?: string;
          shareCode?: string;
          otpSent?: boolean;
          devOtp?: string;
        };
        if (data?.role === "admin" && data.shareCode) {
          setShareCode(data.shareCode);
        }
        if (data?.devOtp) {
          setOtp(data.devOtp);
        }
        setOtpSent(data?.otpSent !== false);
        setStep(2);
      }
    } catch {
      setError("Could not create account — please check your network connection.");
    } finally {
      setLoading(false);
    }
  }

  async function handleStep2(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = z
      .object({ email: z.string().email(), code: z.string().trim().min(1).max(20) })
      .safeParse({ email, code: otp });

    if (!parsed.success) {
      setError("Enter the 6-digit confirmation code from your email.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otp }),
      });
      const data = (await res.json().catch(() => null)) as { error?: { message?: string } };
      if (!res.ok) {
        setError(data?.error?.message ?? "Invalid or expired confirmation code.");
      } else {
        // Automatically sign in upon successful OTP verification
        if (password) {
          const loginRes = await signIn("credentials", {
            email,
            password,
            redirect: false,
          });
          if (loginRes?.ok) {
            window.location.assign(role === "admin" ? "/admin" : "/dashboard");
            return;
          }
        }
        window.location.assign("/auth/signin");
      }
    } catch {
      setError("Verification failed — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ width: "100%" }}>
      {error && (
        <div
          className="input-error-message"
          style={{
            background: "rgba(244, 63, 94, 0.1)",
            padding: "10px 14px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid rgba(244, 63, 94, 0.3)",
            marginBottom: 16,
          }}
          role="alert"
        >
          <span>⚠️</span> {error}
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={handleStep1} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label className="uppercase-label" htmlFor="signup-name" style={{ marginBottom: 6 }}>
              Full Name
            </label>
            <Input
              id="signup-name"
              type="text"
              placeholder="Alex Smith"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="uppercase-label" htmlFor="signup-email" style={{ marginBottom: 6 }}>
              Email Address
            </label>
            <Input
              id="signup-email"
              type="email"
              placeholder="alex@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="uppercase-label" htmlFor="signup-password" style={{ marginBottom: 6 }}>
              Password (Min 8 Characters)
            </label>
            <PasswordField
              id="signup-password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </div>

          <div>
            <label className="uppercase-label" htmlFor="signup-role" style={{ marginBottom: 6 }}>
              Account Type
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button
                type="button"
                onClick={() => setRole("user")}
                style={{
                  padding: "10px",
                  borderRadius: "var(--radius-sm)",
                  border: role === "user" ? "2px solid var(--volt)" : "1px solid var(--border-color)",
                  background: role === "user" ? "var(--surface-raised)" : "var(--surface)",
                  color: "var(--fg)",
                  fontWeight: role === "user" ? 700 : 500,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                👤 Candidate
              </button>
              <button
                type="button"
                onClick={() => setRole("admin")}
                style={{
                  padding: "10px",
                  borderRadius: "var(--radius-sm)",
                  border: role === "admin" ? "2px solid var(--volt)" : "1px solid var(--border-color)",
                  background: role === "admin" ? "var(--surface-raised)" : "var(--surface)",
                  color: "var(--fg)",
                  fontWeight: role === "admin" ? 700 : 500,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                💼 Recruiter / Admin
              </button>
            </div>
          </div>

          {!otpSent && (
            <p className="muted" style={{ margin: 0, fontSize: 12 }}>
              Note: Email delivery unavailable in offline test mode — OTP verification still permitted.
            </p>
          )}

          <PrimaryButton
            type="submit"
            loading={loading}
            style={{ width: "100%", marginTop: 8, minHeight: 46 }}
          >
            Create Account &amp; Proceed →
          </PrimaryButton>
        </form>
      ) : (
        <form onSubmit={handleStep2} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ textAlign: "center", marginBottom: 12 }}>
            <div className="badge badge-sky" style={{ marginBottom: 8 }}>
              Email Verification
            </div>
            <p className="muted" style={{ fontSize: 14 }}>
              Enter the verification code sent to <strong>{email}</strong>
            </p>
          </div>

          {shareCode && (
            <Card
              className="card--highlight"
              style={{
                padding: "16px",
                background: "var(--surface-raised)",
                marginBottom: 12,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--fg-muted)", marginBottom: 4 }}>
                RECRUITER SHARE CODE
              </div>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 18,
                  fontWeight: 800,
                  color: "var(--volt)",
                }}
              >
                {shareCode}
              </div>
              <div className="text-12 muted" style={{ marginTop: 4 }}>
                Save this key. You will need it to login to the Recruiter Portal.
              </div>
            </Card>
          )}

          <div>
            <label className="uppercase-label" htmlFor="signup-otp" style={{ marginBottom: 6 }}>
              6-Digit OTP Code
            </label>
            <Input
              id="signup-otp"
              type="text"
              inputMode="numeric"
              placeholder="e.g. 583912"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              autoFocus
              style={{
                textAlign: "center",
                fontFamily: "var(--font-mono)",
                fontSize: 18,
                letterSpacing: "0.2em",
              }}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: 8,
                fontSize: 13,
              }}
            >
              <button
                type="button"
                disabled={resending}
                onClick={handleResendOtp}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  color: "var(--sky)",
                  cursor: "pointer",
                  textDecoration: "underline",
                  fontSize: 13,
                }}
              >
                {resending ? "Dispatching fresh code..." : "Didn't receive email? Resend code"}
              </button>
              {resendMsg && (
                <span style={{ fontSize: 12, color: "var(--volt)" }}>
                  {resendMsg}
                </span>
              )}
            </div>
          </div>

          <PrimaryButton
            type="submit"
            loading={loading}
            style={{ width: "100%", marginTop: 8, minHeight: 46 }}
          >
            Confirm &amp; Activate Account →
          </PrimaryButton>
        </form>
      )}

      <div style={{ textAlign: "center", marginTop: 20, fontSize: 13 }} className="muted">
        Already have an account?{" "}
        <Link href="/auth/signin" className="link">
          Sign in
        </Link>
      </div>
    </div>
  );
}

export default SignupForm;
