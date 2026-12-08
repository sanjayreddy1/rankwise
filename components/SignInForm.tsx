"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Input } from "@/components/ui/Input";
import { PasswordField } from "@/components/ui/PasswordField";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { signinSchema } from "@/schemas/user";

export function SignInForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Auto-dismiss errors after 5 seconds
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const parsed = signinSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError("Please enter a valid email and password.");
      setSubmitting(false);
      return;
    }

    try {
      const res = await signIn("credentials", {
        email: parsed.data.email,
        password: parsed.data.password,
        redirect: false,
      });

      if (res?.error) {
        setError("Invalid credentials or unverified account. Please check your email and password.");
      } else if (res?.ok) {
        window.location.assign("/dashboard");
      } else {
        setError("Sign in could not be completed. Please try again.");
      }
    } catch {
      setError("Sign in failed — please check your network connection.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {error && (
        <div
          className="input-error-message"
          style={{
            background: "rgba(244, 63, 94, 0.1)",
            padding: "10px 14px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid rgba(244, 63, 94, 0.3)",
          }}
          role="alert"
        >
          <span>⚠️</span> {error}
        </div>
      )}

      <div>
        <label className="uppercase-label" htmlFor="signin-email" style={{ marginBottom: 6 }}>
          Email Address
        </label>
        <Input
          id="signin-email"
          type="email"
          placeholder="candidate@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
          required
        />
      </div>

      <div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <label className="uppercase-label" htmlFor="signin-password">
            Password
          </label>
        </div>
        <PasswordField
          id="signin-password"
          placeholder="••••••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>

      <PrimaryButton
        type="submit"
        loading={submitting}
        style={{ width: "100%", marginTop: 8, minHeight: 46 }}
      >
        Sign In to Dashboard →
      </PrimaryButton>

      <div style={{ textAlign: "center", marginTop: 8, fontSize: 13 }} className="muted">
        Don&apos;t have an account?{" "}
        <Link href="/auth/signup" className="link">
          Create free account
        </Link>
      </div>
    </form>
  );
}

export default SignInForm;
