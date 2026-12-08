"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Input } from "@/components/ui/Input";

interface MeetingItem {
  id: string;
  title: string;
  code: string;
  status: string;
  inviteesCount: number;
  createdAt: string;
}

interface MeetingLobbyProps {
  currentUser?: {
    id?: string;
    name?: string | null;
    email?: string | null;
    role?: string | null;
  } | null;
  initialMeetings?: MeetingItem[];
}

export function MeetingLobby({
  currentUser,
  initialMeetings = [],
}: MeetingLobbyProps) {
  // Join with code state
  const [joinCode, setJoinCode] = useState("");

  // Create meeting state
  const [title, setTitle] = useState("");
  const [inviteeEmails, setInviteeEmails] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [meetings, setMeetings] = useState<MeetingItem[]>(initialMeetings);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);

  // Auto-dismiss success notice and error messages after 5 seconds
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  function handleJoinSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (!clean) return;
    window.location.assign(`/meeting/${encodeURIComponent(clean)}`);
  }

  async function handleCreateMeeting(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please provide a name for the meeting.");
      return;
    }

    const emails = inviteeEmails
      .split(/[,;\n]+/)
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.length > 0 && e.includes("@"));

    if (emails.length === 0) {
      setError("Please provide at least one invitee email address.");
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);
    setCreatedUrl(null);

    try {
      const res = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          invitees: emails,
        }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.meeting) {
        setNotice(
          `Meeting "${data.meeting.title}" created! Code: ${data.meeting.code}. Invitations and direct links were dispatched via SMTP to ${data.invitationsSent} invitee(s).`,
        );
        setCreatedUrl(data.joinUrl);
        setMeetings((prev) => [
          {
            id: data.meeting.id,
            title: data.meeting.title,
            code: data.meeting.code,
            status: data.meeting.status,
            inviteesCount: emails.length,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
        setTitle("");
        setInviteeEmails("");
      } else {
        setError(data?.error?.message ?? "Could not create video meeting.");
      }
    } catch {
      setError("Network error creating meeting.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="page-enter max-content"
      style={{ paddingTop: 36, paddingBottom: 64, maxWidth: 960 }}
    >
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 36 }}>
        <div className="badge badge-volt" style={{ marginBottom: 10 }}>
          📹 Peer-to-Peer WebRTC Video Meetings
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 32 }}>
          Rank<span style={{ color: "var(--volt)" }}>Wise</span> Live Video Rooms
        </h1>
        <p className="muted" style={{ maxWidth: 600, margin: "0 auto", fontSize: 15 }}>
          High-definition face-to-face video conferencing with built-in MediaPipe AI face
          tracking, attentiveness analytics, and screen sharing.
        </p>
      </div>

      {error && (
        <div
          className="input-error-message"
          style={{
            background: "rgba(244, 63, 94, 0.1)",
            padding: "12px 16px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid rgba(244, 63, 94, 0.3)",
            marginBottom: 24,
          }}
          role="alert"
        >
          <span>⚠️</span> {error}
        </div>
      )}

      {notice && (
        <div
          style={{
            background: "rgba(163, 230, 53, 0.1)",
            border: "1px solid rgba(163, 230, 53, 0.3)",
            color: "var(--volt)",
            padding: "16px 20px",
            borderRadius: "var(--radius-sm)",
            marginBottom: 24,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>
            ✅ {notice}
          </div>
          {createdUrl && (
            <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 10 }}>
              <Link
                href={createdUrl}
                className="btn btn-primary"
                style={{ fontSize: 13, textDecoration: "none" }}
              >
                Join Meeting Now ➔
              </Link>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  navigator.clipboard.writeText(createdUrl);
                  alert("Meeting joining link copied to clipboard!");
                }}
                style={{ fontSize: 13 }}
              >
                📋 Copy Direct Link
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Grid: Join with Code | Create Meeting */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 24, marginBottom: 36 }}>
        {/* Card 1: Join Meeting with Code */}
        <Card className="card--elevated" style={{ padding: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <span style={{ fontSize: 24 }}>🔑</span>
            <h3 style={{ margin: 0, fontSize: 18 }}>Join Meeting</h3>
          </div>
          <p className="muted" style={{ margin: "0 0 20px", fontSize: 13 }}>
            Have a meeting access code from an interview invite or recruiter? Enter it below:
          </p>

          <form onSubmit={handleJoinSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label className="uppercase-label" style={{ marginBottom: 6 }}>
                Meeting Access Code
              </label>
              <Input
                type="text"
                placeholder="e.g. RW-8392-X"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                required
                style={{
                  fontFamily: "var(--font-mono)",
                  fontWeight: 700,
                  fontSize: 16,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              />
            </div>

            <PrimaryButton type="submit" style={{ minHeight: 46 }}>
              Enter Video Room ➔
            </PrimaryButton>
          </form>
        </Card>

        {/* Card 2: Create WebRTC Meeting & Send Invites */}
        <Card className="card--elevated" style={{ padding: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <span style={{ fontSize: 24 }}>✨</span>
            <h3 style={{ margin: 0, fontSize: 18 }}>Create Video Meeting</h3>
          </div>
          <p className="muted" style={{ margin: "0 0 20px", fontSize: 13 }}>
            Create an instant room and email invitations with joining link &amp; code:
          </p>

          {currentUser ? (
            <form onSubmit={handleCreateMeeting} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label className="uppercase-label" style={{ marginBottom: 6 }}>
                  Meeting Name / Purpose
                </label>
                <Input
                  type="text"
                  placeholder="e.g. Senior Frontend Architecture Interview"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="uppercase-label" style={{ marginBottom: 6 }}>
                  Invitees Email Addresses (Comma-separated)
                </label>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="candidate@company.com, hiring.manager@company.com"
                  value={inviteeEmails}
                  onChange={(e) => setInviteeEmails(e.target.value)}
                  required
                  style={{ lineHeight: 1.4, fontSize: 13 }}
                />
                <span className="text-12 muted" style={{ display: "block", marginTop: 4 }}>
                  Each invitee will receive an email with their code and one-click join link.
                </span>
              </div>

              <PrimaryButton type="submit" loading={loading} style={{ minHeight: 46 }}>
                Create Meeting &amp; Send Invites ➔
              </PrimaryButton>
            </form>
          ) : (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <p className="muted" style={{ marginBottom: 16, fontSize: 14 }}>
                Please sign in to schedule meetings and dispatch SMTP invitations.
              </p>
              <Link href="/auth/signin" className="btn btn-primary" style={{ textDecoration: "none" }}>
                Sign In to Schedule Meetings
              </Link>
            </div>
          )}
        </Card>
      </div>

      {/* Recent Meetings List */}
      {meetings.length > 0 && (
        <Card className="card--elevated" style={{ padding: 28 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: 18 }}>Your Created Meetings</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {meetings.map((m) => (
              <div
                key={m.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "14px 18px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--surface-raised)",
                  border: "1px solid var(--border-color)",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{m.title}</div>
                  <div className="text-12 muted">
                    Code: <strong style={{ color: "var(--volt)" }}>{m.code}</strong> ·{" "}
                    {m.inviteesCount} Invitee(s) · Created:{" "}
                    {new Date(m.createdAt).toLocaleDateString()}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      const url = `${window.location.origin}/meeting/${m.code}`;
                      navigator.clipboard.writeText(url);
                      alert(`Meeting link copied: ${url}`);
                    }}
                    style={{ fontSize: 12, padding: "4px 10px", minHeight: 30 }}
                  >
                    📋 Copy Link
                  </button>
                  <Link
                    href={`/meeting/${m.code}`}
                    className="btn btn-primary"
                    style={{ fontSize: 12, padding: "4px 12px", minHeight: 30, textDecoration: "none" }}
                  >
                    Join Call ➔
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </main>
  );
}
