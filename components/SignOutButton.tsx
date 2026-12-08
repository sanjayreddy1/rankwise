"use client";

import { useEffect, useState } from "react";

import { PrimaryButton } from "@/components/ui/PrimaryButton";

export function SignOutButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-dismiss errors after 5 seconds
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  async function handleSignOut() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/signout", { method: "POST" });
      if (!res.ok) {
        setError("Sign out failed. Please try again.");
      } else {
        window.location.assign("/auth/signin");
      }
    } catch {
      setError("Sign out failed. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div className="row-center row-wrap" style={{ gap: 12, justifyContent: "center" }}>
      <PrimaryButton loading={loading} onClick={() => void handleSignOut()}>
        Sign out
      </PrimaryButton>
      {error ? <p className="input-error-message">{error}</p> : null}
    </div>
  );
}

export default SignOutButton;
