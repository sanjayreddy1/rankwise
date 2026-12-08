"use client";

import { useEffect, useState, type FormEvent } from "react";

import { Input } from "@/components/ui/Input";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { z } from "zod";

/** Admin login: POST /api/auth/admin-login with the share code. */
export function AdminLoginForm() {
  const [shareCode, setShareCode] = useState("");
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
    const parsed = z.object({ shareCode: z.string().trim().min(1).max(40) }).safeParse({ shareCode });
    if (!parsed.success) {
      setError("Enter your admin share code.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shareCode: parsed.data.shareCode }),
      });
      const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (res.ok) {
        window.location.assign("/admin");
      } else {
        setError(data?.error?.message ?? "Invalid share code or not an admin account.");
      }
    } catch {
      setError("Something went wrong — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="full-width">
      {error ? (
        <p className="input-error-message" role="alert">
          {error}
        </p>
      ) : null}
      <Input id="admin-share-code" label="Admin share code" type="text" value={shareCode} onChange={(e) => setShareCode(e.target.value)} required />
      <PrimaryButton type="submit" loading={loading} className="mt-16" style={{ width: "100%" }}>
        Login as Admin
      </PrimaryButton>
    </form>
  );
}
