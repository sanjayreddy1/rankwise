"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Card } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { Input } from "@/components/ui/Input";
import { ResumeUploader } from "@/components/ResumeUploader";
import { z } from "zod";

interface CandidateDraft {
  email: string;
  resume: string;
}

interface InterviewRow {
  id: string;
  jd: string;
  code: string;
  status: string;
  createdAt: Date;
  atsPassed: number;
  candidates: unknown[];
}

export interface UserRow {
  id: string;
  email: string;
  name: string;
  role: string;
  isVerified: boolean;
  createdAt: Date;
  sessionsCount: number;
  interviewsCount: number;
}

interface CreateResult {
  ok?: boolean;
  interview?: {
    id: string;
    code: string;
    status: string;
    atsPassed: number;
    jd: string;
    createdAt: string;
  };
}

interface JdRequirementMatch {
  requirement: string;
  status: "Strong match" | "Match" | "Limited evidence" | "Not demonstrated";
  evidence?: string;
}

interface AtsResult {
  atsScore: number;
  atsPass: boolean;
  missingKeywords: string[];
  matchedPoints?: string[];
  missingPoints?: string[];
  requirementsTable?: JdRequirementMatch[];
  summary: string;
}

interface AdminDashboardProps {
  interviews: InterviewRow[];
  initialUsers?: UserRow[];
  currentAdminId?: string;
}

export function AdminDashboard({
  interviews: initialInterviews,
  initialUsers = [],
  currentAdminId,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"ats" | "create" | "list" | "users" | "meetings">("users");

  // User management state
  const [users, setUsers] = useState<UserRow[]>(initialUsers);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  // ATS Scanner state
  const [scanJd, setScanJd] = useState("");
  const [scanResume, setScanResume] = useState("");
  const [scanResult, setScanResult] = useState<AtsResult | null>(null);
  const [scanLoading, setScanLoading] = useState(false);

  // Create Interview state
  const [interviews, setInterviews] = useState<InterviewRow[]>(initialInterviews);
  const [jd, setJd] = useState("");
  const [candidates, setCandidates] = useState<CandidateDraft[]>([{ email: "", resume: "" }]);
  const [newEmail, setNewEmail] = useState("");
  const [newResume, setNewResume] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Auto-dismiss success notice and warning/error popups after 5 seconds
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!err) return;
    const timer = setTimeout(() => setErr(null), 5000);
    return () => clearTimeout(timer);
  }, [err]);

  // WebRTC Meetings state
  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingEmails, setMeetingEmails] = useState("");
  const [meetingLoading, setMeetingLoading] = useState(false);
  const [adminMeetings, setAdminMeetings] = useState<
    Array<{
      id: string;
      title: string;
      code: string;
      status: string;
      inviteesCount: number;
      createdAt: string;
    }>
  >([]);

  async function handleCreateAdminMeeting(e: FormEvent) {
    e.preventDefault();
    if (!meetingTitle.trim()) {
      setErr("Meeting title is required.");
      return;
    }
    const emails = meetingEmails
      .split(/[,;\n]+/)
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.length > 0 && e.includes("@"));

    if (emails.length === 0) {
      setErr("Please provide at least one invitee email address.");
      return;
    }

    setMeetingLoading(true);
    setErr(null);
    setNotice(null);

    try {
      const res = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: meetingTitle.trim(),
          invitees: emails,
        }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.meeting) {
        setNotice(
          `Meeting "${data.meeting.title}" created! Code: ${data.meeting.code}. SMTP invitations and direct links sent to ${data.invitationsSent} invitee(s).`,
        );
        setAdminMeetings((prev) => [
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
        setMeetingTitle("");
        setMeetingEmails("");
      } else {
        setErr(data?.error?.message ?? "Failed to create meeting.");
      }
    } catch {
      setErr("Network error creating meeting.");
    } finally {
      setMeetingLoading(false);
    }
  }

  function addCandidate() {
    if (newEmail.trim().length > 0) {
      setCandidates((c) => [...c, { email: newEmail.trim(), resume: newResume }]);
      setNewEmail("");
      setNewResume("");
    }
  }

  async function handleDeleteUser(user: UserRow) {
    if (user.id === currentAdminId) {
      alert("You cannot delete your own active admin account.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete user "${user.name}" (${user.email})?\n\nThis will permanently remove the user, their interview sessions, transcripts, and evaluation scorecards.`,
    );
    if (!confirmed) return;

    setDeletingUserId(user.id);
    setErr(null);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });
      const data = await res.json().catch(() => null);

      if (res.ok) {
        setUsers((prev) => prev.filter((u) => u.id !== user.id));
        setNotice(`User ${user.email} was successfully deleted.`);
      } else {
        setErr(
          (data?.error as { message?: string } | undefined)?.message ?? "Failed to delete user.",
        );
      }
    } catch {
      setErr("Network error: Could not reach the user management service.");
    } finally {
      setDeletingUserId(null);
    }
  }

  async function handleScan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = z
      .object({ jd: z.string().min(10).max(5000), resumeText: z.string().min(10).max(10000) })
      .safeParse({ jd: scanJd, resumeText: scanResume });

    if (!parsed.success) {
      setErr("Please enter both the Job Description and candidate resume to scan.");
      return;
    }

    setScanLoading(true);
    setErr(null);
    setScanResult(null);

    try {
      const res = await fetch("/api/admin/ats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setScanResult(data as AtsResult);
      } else {
        setErr((data?.error as { message?: string } | undefined)?.message ?? "ATS scan failed.");
      }
    } catch {
      setErr("Network error while running ATS scan.");
    } finally {
      setScanLoading(false);
    }
  }

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const activeCandidates = candidates.filter(
      (c) => c.email.trim().length > 0 && c.resume.trim().length > 0,
    );

    const parsed = z
      .object({
        jd: z.string().trim().min(10).max(5000),
        candidates: z
          .array(
            z.object({
              email: z.string().email(),
              resume: z.string().min(1).max(10000),
            }),
          )
          .min(1, "Add at least one candidate with email and resume")
          .max(10),
      })
      .safeParse({
        jd,
        candidates: activeCandidates,
      });

    if (!parsed.success) {
      setErr(parsed.error.issues[0]?.message ?? "Please enter a valid JD and at least one candidate.");
      return;
    }

    setLoading(true);
    setErr(null);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        const result = data as CreateResult;
        setNotice(
          `Interview created! Code: ${result.interview?.code || "GENERATED"}. Candidates were automatically emailed their access credentials via SMTP.`,
        );
        if (result.interview) {
          const newRow: InterviewRow = {
            id: result.interview.id,
            jd: result.interview.jd,
            code: result.interview.code,
            status: result.interview.status,
            createdAt: new Date(result.interview.createdAt),
            atsPassed: result.interview.atsPassed,
            candidates: [],
          };
          setInterviews((prev) => [newRow, ...prev]);
        }
        setJd("");
        setCandidates([{ email: "", resume: "" }]);
        setNewEmail("");
        setNewResume("");
      } else {
        setErr((data?.error as { message?: string } | undefined)?.message ?? "Could not create interview.");
      }
    } catch {
      setErr("Could not create interview session.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-enter max-content" style={{ paddingTop: 36, paddingBottom: 64, maxWidth: 1040 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 28,
        }}
      >
        <div>
          <div className="badge badge-volt" style={{ marginBottom: 6 }}>
            Recruiter &amp; Admin Suite
          </div>
          <h1 style={{ margin: 0, fontSize: 30 }}>Interview Administration Portal</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            Candidate user management, ATS screening, and interview scheduling.
          </p>
        </div>

        {/* Tab switcher */}
        <div
          style={{
            display: "flex",
            gap: 6,
            background: "var(--surface-raised)",
            padding: 4,
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--border-color)",
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`btn ${activeTab === "users" ? "btn-primary" : "btn-ghost"}`}
            style={{ fontSize: 13, padding: "6px 14px", minHeight: 32 }}
          >
            👥 Users ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ats")}
            className={`btn ${activeTab === "ats" ? "btn-primary" : "btn-ghost"}`}
            style={{ fontSize: 13, padding: "6px 14px", minHeight: 32 }}
          >
            ⚡ ATS Scanner
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("create")}
            className={`btn ${activeTab === "create" ? "btn-primary" : "btn-ghost"}`}
            style={{ fontSize: 13, padding: "6px 14px", minHeight: 32 }}
          >
            + New Interview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("meetings")}
            className={`btn ${activeTab === "meetings" ? "btn-primary" : "btn-ghost"}`}
            style={{ fontSize: 13, padding: "6px 14px", minHeight: 32 }}
          >
            📹 Video Meetings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("list")}
            className={`btn ${activeTab === "list" ? "btn-primary" : "btn-ghost"}`}
            style={{ fontSize: 13, padding: "6px 14px", minHeight: 32 }}
          >
            📋 Interviews ({interviews.length})
          </button>
        </div>
      </div>

      {err && (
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
          <span>⚠️</span> {err}
        </div>
      )}

      {notice && (
        <div
          style={{
            background: "rgba(16, 185, 129, 0.1)",
            color: "var(--emerald)",
            padding: "12px 16px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            marginBottom: 20,
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          ✅ {notice}
        </div>
      )}

      {/* Tab: Users Management (with DELETE USER) */}
      {activeTab === "users" && (
        <Card className="card--elevated" style={{ padding: 28 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 20,
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div>
              <h3 style={{ margin: "0 0 4px" }}>Registered Candidates &amp; Users</h3>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                Inspect registered users, role permissions, and manage/delete accounts.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <span className="badge badge-sky">
                {users.filter((u) => u.role === "user").length} Candidates
              </span>
              <span className="badge badge-volt">
                {users.filter((u) => u.role === "admin").length} Admins
              </span>
            </div>
          </div>

          {users.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {users.map((u) => {
                const isCurrent = u.id === currentAdminId;
                const isDeleting = deletingUserId === u.id;

                return (
                  <div
                    key={u.id}
                    style={{
                      padding: "16px 20px",
                      borderRadius: "var(--radius-sm)",
                      background: "var(--surface-raised)",
                      border: "1px solid var(--border-color)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 14,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: "50%",
                          background: u.role === "admin" ? "var(--volt)" : "var(--navy)",
                          color: u.role === "admin" ? "#030D1E" : "var(--volt)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 800,
                          fontSize: 15,
                        }}
                      >
                        {u.name?.[0]?.toUpperCase() || "U"}
                      </div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontWeight: 700, fontSize: 15 }}>{u.name}</span>
                          <span
                            className={`badge ${u.role === "admin" ? "badge-volt" : "badge-sky"}`}
                            style={{ fontSize: 11, padding: "2px 8px" }}
                          >
                            {u.role.toUpperCase()}
                          </span>
                          {u.isVerified && (
                            <span className="badge badge-emerald" style={{ fontSize: 11, padding: "2px 8px" }}>
                              ✓ Verified
                            </span>
                          )}
                          {isCurrent && (
                            <span className="badge" style={{ fontSize: 11, padding: "2px 8px" }}>
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-12 muted" style={{ marginTop: 3 }}>
                          {u.email} · Registered: {new Date(u.createdAt).toLocaleDateString()} · {u.sessionsCount} Mocks
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <button
                        type="button"
                        disabled={isCurrent || isDeleting}
                        onClick={() => handleDeleteUser(u)}
                        style={{
                          padding: "6px 14px",
                          borderRadius: "var(--radius-sm)",
                          background: isCurrent ? "transparent" : "rgba(244, 63, 94, 0.1)",
                          color: isCurrent ? "var(--fg-subtle)" : "var(--rose)",
                          border: isCurrent ? "1px solid var(--border-color)" : "1px solid rgba(244, 63, 94, 0.3)",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: isCurrent ? "not-allowed" : "pointer",
                          transition: "var(--transition)",
                        }}
                        title={isCurrent ? "You cannot delete your own account" : "Delete user"}
                      >
                        {isDeleting ? "Deleting..." : "🗑 Delete User"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="muted" style={{ textAlign: "center", padding: "40px 0" }}>
              No registered users found.
            </div>
          )}
        </Card>
      )}

      {/* Tab: ATS Scanner */}
      {activeTab === "ats" && (
        <Card className="card--elevated" style={{ padding: 32 }}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ margin: "0 0 6px" }}>ATS Resume Keyword &amp; Match Analysis</h3>
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>
              Scan candidate resumes against role requirements to filter high-probability fits.
            </p>
          </div>

          <form onSubmit={handleScan} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label className="uppercase-label" htmlFor="ats-jd" style={{ marginBottom: 6 }}>
                Job Description (JD)
              </label>
              <textarea
                id="ats-jd"
                className="input"
                rows={4}
                placeholder="Paste the target requirements..."
                value={scanJd}
                onChange={(e) => setScanJd(e.target.value)}
                required
              />
            </div>

            <ResumeUploader
              id="ats-resume"
              value={scanResume}
              onChange={setScanResume}
              label="Candidate Resume (PDF or Text)"
              required
              placeholder="Paste candidate work history and skills, or drop their PDF resume..."
            />

            <PrimaryButton type="submit" loading={scanLoading} style={{ minHeight: 46 }}>
              Run ATS Compatibility Scan ➔
            </PrimaryButton>

            {scanResult && (
              <div
                style={{
                  marginTop: 24,
                  padding: 24,
                  borderRadius: "var(--radius-md)",
                  background: "var(--surface-raised)",
                  border: scanResult.atsPass
                    ? "2px solid var(--emerald)"
                    : "2px solid var(--rose)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 20,
                }}
              >
                {/* Score Header */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 12,
                    borderBottom: "1px solid var(--border-color)",
                    paddingBottom: 16,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div
                      style={{
                        fontSize: 32,
                        fontWeight: 900,
                        fontFamily: "var(--font-mono)",
                        color: scanResult.atsPass ? "var(--emerald)" : "var(--rose)",
                      }}
                    >
                      {scanResult.atsScore}
                      <span style={{ fontSize: 16, color: "var(--fg-muted)", fontWeight: 500 }}>
                        {" "}/ 100
                      </span>
                    </div>
                    <span
                      className={`badge ${scanResult.atsPass ? "badge-emerald" : "badge-rose"}`}
                      style={{ fontSize: 13, padding: "6px 14px", fontWeight: 700 }}
                    >
                      {scanResult.atsPass ? "✓ ATS PASSED (SCHEDULE READY)" : "✗ BELOW THRESHOLD"}
                    </span>
                  </div>
                  <span className="text-12 muted">
                    Pass threshold: 60/100 · Verified via Multi-Tier ATS Engine
                  </span>
                </div>

                {/* Summary */}
                <div
                  style={{
                    padding: 14,
                    borderRadius: "var(--radius-sm)",
                    background: "var(--surface)",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--volt)", marginBottom: 4 }}>
                    EXECUTIVE MATCH SUMMARY
                  </div>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
                    {scanResult.summary}
                  </p>
                </div>

                {/* Matches & Missing Points 2-Column Grid */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: 16,
                  }}
                >
                  {/* Matching Points */}
                  <div
                    style={{
                      padding: 16,
                      borderRadius: "var(--radius-sm)",
                      background: "rgba(16, 185, 129, 0.05)",
                      border: "1px solid rgba(16, 185, 129, 0.2)",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: "var(--emerald)",
                        marginBottom: 10,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <span>✓</span> MATCHING POINTS &amp; STRENGTHS
                    </div>
                    {scanResult.matchedPoints && scanResult.matchedPoints.length > 0 ? (
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, display: "flex", flexDirection: "column", gap: 6 }}>
                        {scanResult.matchedPoints.map((pt, idx) => (
                          <li key={idx} style={{ color: "var(--fg)" }}>
                            {pt}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-12 muted" style={{ margin: 0 }}>
                        Candidate meets baseline general requirements.
                      </p>
                    )}
                  </div>

                  {/* Missing Points */}
                  <div
                    style={{
                      padding: 16,
                      borderRadius: "var(--radius-sm)",
                      background: "rgba(244, 63, 94, 0.05)",
                      border: "1px solid rgba(244, 63, 94, 0.2)",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: "var(--rose)",
                        marginBottom: 10,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <span>⚠️</span> MISSING POINTS &amp; JD GAPS
                    </div>
                    {scanResult.missingPoints && scanResult.missingPoints.length > 0 ? (
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, display: "flex", flexDirection: "column", gap: 6 }}>
                        {scanResult.missingPoints.map((pt, idx) => (
                          <li key={idx} style={{ color: "var(--fg)" }}>
                            {pt}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-12 muted" style={{ margin: 0 }}>
                        No critical technical blockers identified.
                      </p>
                    )}
                  </div>
                </div>

                {/* Table: How your resume matches the JD */}
                {scanResult.requirementsTable && scanResult.requirementsTable.length > 0 && (
                  <div>
                    <div style={{ marginBottom: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                        📋 How your resume matches the JD
                      </h4>
                      <span className="text-12 muted">
                        {scanResult.requirementsTable.length} requirements evaluated
                      </span>
                    </div>

                    <div style={{ overflowX: "auto", border: "1px solid var(--border-color)", borderRadius: "var(--radius-sm)" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                        <thead>
                          <tr style={{ background: "var(--surface)", borderBottom: "1px solid var(--border-color)", textAlign: "left" }}>
                            <th style={{ padding: "10px 14px", fontWeight: 700, width: "35%" }}>JD Requirement</th>
                            <th style={{ padding: "10px 14px", fontWeight: 700, width: "25%" }}>Your Resume</th>
                            <th style={{ padding: "10px 14px", fontWeight: 700, width: "40%" }}>Evidence &amp; Analysis</th>
                          </tr>
                        </thead>
                        <tbody>
                          {scanResult.requirementsTable.map((row, idx) => {
                            let badgeStyle: React.CSSProperties = { fontWeight: 700, fontSize: 11, padding: "3px 10px" };
                            let badgeClass = "badge";

                            if (row.status === "Strong match") {
                              badgeClass = "badge-emerald";
                              badgeStyle = { ...badgeStyle, background: "rgba(16, 185, 129, 0.2)", color: "#10B981", border: "1px solid #10B981" };
                            } else if (row.status === "Match") {
                              badgeClass = "badge-sky";
                            } else if (row.status === "Limited evidence") {
                              badgeStyle = { ...badgeStyle, background: "rgba(245, 158, 11, 0.15)", color: "#F59E0B", border: "1px solid #F59E0B" };
                            } else {
                              badgeClass = "badge-rose";
                            }

                            return (
                              <tr
                                key={idx}
                                style={{
                                  borderBottom: idx === (scanResult.requirementsTable?.length ?? 0) - 1 ? "none" : "1px solid var(--border-color)",
                                  background: idx % 2 === 0 ? "var(--surface-raised)" : "var(--surface)",
                                }}
                              >
                                <td style={{ padding: "10px 14px", fontWeight: 600 }}>
                                  {row.requirement}
                                </td>
                                <td style={{ padding: "10px 14px" }}>
                                  <span className={badgeClass} style={badgeStyle}>
                                    {row.status === "Strong match" && "● "}
                                    {row.status === "Match" && "✓ "}
                                    {row.status === "Limited evidence" && "▲ "}
                                    {row.status === "Not demonstrated" && "✕ "}
                                    {row.status}
                                  </span>
                                </td>
                                <td style={{ padding: "10px 14px", color: "var(--fg-muted)", fontSize: 12 }}>
                                  {row.evidence || (row.status === "Not demonstrated" ? "Not found in resume" : "Demonstrated in work experience")}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Missing Keywords Tags */}
                {scanResult.missingKeywords && scanResult.missingKeywords.length > 0 && (
                  <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: 14 }}>
                    <span className="text-12 muted" style={{ display: "block", marginBottom: 6 }}>
                      Recommended Keywords to Add to Resume:
                    </span>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {scanResult.missingKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="badge"
                          style={{
                            fontSize: 11,
                            padding: "3px 10px",
                            background: "rgba(244, 63, 94, 0.1)",
                            color: "var(--rose)",
                            border: "1px solid rgba(244, 63, 94, 0.25)",
                            fontFamily: "var(--font-mono)",
                          }}
                        >
                          + {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </form>
        </Card>
      )}

      {/* Tab: Create Interview */}
      {activeTab === "create" && (
        <Card className="card--elevated" style={{ padding: 32 }}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ margin: "0 0 6px" }}>Schedule Candidate Interviews</h3>
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>
              Specify the role requirements and candidate list. Each candidate receives an interview code via SMTP.
            </p>
          </div>

          <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div>
              <label className="uppercase-label" style={{ marginBottom: 6 }}>
                Job Description (JD)
              </label>
              <textarea
                className="input"
                rows={5}
                placeholder="Job description and technical stack..."
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="uppercase-label" style={{ marginBottom: 8 }}>
                Candidate Roster ({candidates.length})
              </label>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {candidates.map((c, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 16,
                      borderRadius: "var(--radius-sm)",
                      background: "var(--surface-raised)",
                      border: "1px solid var(--border-color)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="text-12 muted">Candidate #{i + 1}</span>
                      {i > 0 && (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => setCandidates((cs) => cs.filter((_, j) => j !== i))}
                          style={{ fontSize: 12, padding: "2px 8px", minHeight: 24, color: "var(--rose)" }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <Input
                      label="Candidate Email"
                      type="email"
                      value={c.email}
                      onChange={(e) =>
                        setCandidates((cs) =>
                          cs.map((x, j) => (j === i ? { ...x, email: e.target.value } : x)),
                        )
                      }
                      placeholder="applicant@example.com"
                      required
                    />
                    <div>
                      <ResumeUploader
                        id={`candidate-resume-${i}`}
                        value={c.resume}
                        onChange={(text) =>
                          setCandidates((cs) =>
                            cs.map((x, j) => (j === i ? { ...x, resume: text } : x)),
                          )
                        }
                        label="Candidate Resume (PDF or Text)"
                        required
                        compact
                        placeholder="Paste applicant resume or drop their PDF..."
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick add candidate */}
            <div
              style={{
                display: "flex",
                gap: 12,
                alignItems: "flex-end",
                padding: 16,
                background: "var(--surface)",
                borderRadius: "var(--radius-sm)",
                border: "1px dashed var(--border-color)",
              }}
            >
              <div style={{ flex: 1 }}>
                <Input
                  label="Add Candidate Email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="new.applicant@example.com"
                />
              </div>
              <SecondaryButton onClick={addCandidate} style={{ minHeight: 44 }}>
                + Add to Roster
              </SecondaryButton>
            </div>

            <PrimaryButton type="submit" loading={loading} style={{ minHeight: 46 }}>
              Generate Interview Codes &amp; Send Invites ➔
            </PrimaryButton>
          </form>
        </Card>
      )}

      {/* Tab: List of Interviews */}
      {activeTab === "list" && (
        <Card className="card--elevated" style={{ padding: 32 }}>
          <h3 style={{ margin: "0 0 16px" }}>Created Interviews</h3>
          {interviews.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {interviews.map((inv) => (
                <div
                  key={inv.id}
                  style={{
                    padding: "16px 20px",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--surface-raised)",
                    border: "1px solid var(--border-color)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontWeight: 800,
                          fontSize: 16,
                          color: "var(--volt)",
                        }}
                      >
                        {inv.code}
                      </span>
                      <span className="badge badge-sky">{inv.status.toUpperCase()}</span>
                      <span className="badge badge-emerald">{inv.atsPassed} ATS Passed</span>
                    </div>
                    <p className="muted" style={{ margin: "6px 0 0", fontSize: 13 }}>
                      {inv.jd.slice(0, 100)}…
                    </p>
                  </div>

                  <div className="text-12 muted">
                    Created: {new Date(inv.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="muted" style={{ textAlign: "center", padding: "40px 0" }}>
              No interviews created yet. Use the &quot;+ New Interview&quot; tab to schedule.
            </div>
          )}
        </Card>
      )}

      {/* Tab: WebRTC Video Meetings & Face-to-Face */}
      {activeTab === "meetings" && (
        <Card className="card--elevated" style={{ padding: 32 }}>
          <div style={{ marginBottom: 20 }}>
            <div className="badge badge-volt" style={{ marginBottom: 6 }}>
              WebRTC Live Video &amp; Face Attentiveness
            </div>
            <h3 style={{ margin: "0 0 6px" }}>Schedule Face-to-Face Video Meetings</h3>
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>
              Create an encrypted peer-to-peer WebRTC video room. Meeting code and direct join links
              are automatically dispatched via SMTP to all candidate and interviewer email IDs.
            </p>
          </div>

          <form onSubmit={handleCreateAdminMeeting} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label className="uppercase-label" style={{ marginBottom: 6 }}>
                Meeting Title / Purpose
              </label>
              <Input
                type="text"
                placeholder="e.g. Senior Distributed Systems System Design Round - Sanjay"
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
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
                placeholder="candidate@gmail.com, interviewer@company.com"
                value={meetingEmails}
                onChange={(e) => setMeetingEmails(e.target.value)}
                required
                style={{ fontSize: 13, lineHeight: 1.4 }}
              />
              <span className="text-12 muted" style={{ display: "block", marginTop: 4 }}>
                Each recipient will receive an email containing the meeting code and one-click direct access link.
              </span>
            </div>

            <PrimaryButton type="submit" loading={meetingLoading} style={{ minHeight: 46 }}>
              Create Meeting &amp; Dispatch SMTP Invites ➔
            </PrimaryButton>
          </form>

          {/* Active Meetings List */}
          {adminMeetings.length > 0 && (
            <div style={{ marginTop: 32, borderTop: "1px solid var(--border-color)", paddingTop: 24 }}>
              <h4 style={{ margin: "0 0 14px", fontSize: 16 }}>Recently Created Meetings</h4>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {adminMeetings.map((m) => (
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
                          alert(`Meeting joining URL copied to clipboard: ${url}`);
                        }}
                        style={{ fontSize: 12, padding: "4px 10px", minHeight: 30 }}
                      >
                        📋 Copy Link
                      </button>
                      <a
                        href={`/meeting/${m.code}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-primary"
                        style={{ fontSize: 12, padding: "4px 14px", minHeight: 30, textDecoration: "none" }}
                      >
                        Join Room ➔
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}
    </main>
  );
}

export default AdminDashboard;
