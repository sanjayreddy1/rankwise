/** HTML email templates (design.md palette; inline styles — mail clients don't support CSS files). */

/** Palette constants (design.md: --sky/--navy/--volt). */
const PAL = {
  bg: "#061B3D",
  fg: "#A8D7F7",
  accent: "#F4F500",
};

/** Brand-styled email shell wrapper using the design palette. */
export function emailShell(title: string, body: string): string {
  return [
    "<!DOCTYPE html>",
    `<html><head><meta charset="utf-8"><title>${title}</title></head><body style="margin:0;padding:24px;font-family:Inter,system-ui,sans-serif;background:${PAL.bg};color:${PAL.fg}">`,
    `<div style="max-width:600px;margin:0 auto;padding:32px;border:3px solid ${PAL.fg};border-radius:3px;background:${PAL.bg};color:${PAL.fg};font-size:16px;line-height:1.5">`,
    `<h1 style="font-size:24px;margin:0 0 16px 0;color:${PAL.fg}">${title}</h1>`,
    body,
    `<p style="font-size:12px;opacity:0.7;margin-top:24px">interview-coach — please do not share your interview code.</p>`,
    "</div></body></html>",
  ].join("");
}

/** Invite email sent to candidates (security.md: SMTP mailing). */
export function inviteEmailTemplate(data: InviteEmailData): {
  subject: string;
  html: string;
} {
  const { code, jdPreview, atsScore, atsPass, inviteUrl } = data;
  const subject = `You are invited to an interview — enter code: ${code}`;
  const html = emailShell(
    "You are invited to an interview",
    [
      "<p>Hi,</p>",
      "<p>You have been invited to an interview — a great next step for your candidacy.</p>",
      `<p><strong>Job description:</strong><br/><em>${jdPreview.slice(0, 200)}${jdPreview.length > 200 ? "…" : ""}</em></p>`,
      `<p><strong>Interview code:</strong><br/><span style="font-size:28px;font-weight:700;letter-spacing:0.2em;color:${PAL.accent};">${code}</span></p>`,
      `<p><a href="${inviteUrl}" style="display:inline-block;padding:14px 28px;background:${PAL.accent};color:${PAL.bg};font-weight:700;border:3px solid ${PAL.bg};border-radius:0;text-decoration:none;">Open interview →</a></p>`,
      `<p>ATS score: ${atsScore}/100 — ${atsPass ? "you have been scheduled" : "not scheduled"}.</p>`,
      "<p>Enter the code on the interview page (or click the button) to begin.</p>",
    ].join(""),
  );
  return { subject, html };
}

export interface InviteEmailData {
  code: string;
  jdPreview: string;
  atsScore: number;
  atsPass: boolean;
  inviteUrl: string;
}

/** Interview score mail sent after the AI-hosted interview completes. */
export function interviewScoreEmailTemplate(data: InterviewScoreData): {
  subject: string;
  html: string;
} {
  const subject = `Interview score — ${data.job.title} at ${data.job.company} — ${data.score}/100`;
  const metricsHtml = data.metrics
    .map((m) => `<li>${m.name}: ${m.points}/20</li>`)
    .join("");
  const html = emailShell(
    "Interview score",
    [
      `<p>Hi ${data.email},</p>`,
      `<p>Your ${data.job.title.toLowerCase()} interview with ${data.job.company} (${data.job.level}) — score: <strong style="color:${PAL.accent}">${data.score}/100</strong>.</p>`,
      "<p>Metrics (20 points each × 5):</p>",
      `<ul>${metricsHtml}</ul>`,
      data.language ? `<p>Solution language: ${data.language}.</p>` : "",
    ].join(""),
  );
  return { subject, html };
}

export interface InterviewScoreData {
  email: string;
  job: { title: string; company: string; level: string };
  score: number;
  metrics: Array<{ name: string; points: number }>;
  language: string;
}

export interface WelcomeOtpData {
  email: string;
  code: string;
}

export interface MeetingInviteEmailData {
  meetingTitle: string;
  hostName: string;
  meetingCode: string;
  joinUrl: string;
  recipientEmail: string;
}

/** RankWise WebRTC face-to-face video meeting invitation email. */
export function meetingInviteEmailTemplate(data: MeetingInviteEmailData): {
  subject: string;
  html: string;
} {
  const { meetingTitle, hostName, meetingCode, joinUrl } = data;
  const subject = `RankWise Video Meeting: ${meetingTitle} (Code: ${meetingCode})`;
  const html = emailShell(
    `You are invited to a live video meeting`,
    [
      `<p>Hi,</p>`,
      `<p><strong>${hostName}</strong> has invited you to a live face-to-face video meeting on <strong>RankWise</strong>.</p>`,
      `<div style="background:rgba(255,255,255,0.06);padding:16px;border-radius:6px;margin:20px 0;border-left:4px solid ${PAL.accent}">`,
      `<p style="margin:0 0 8px"><strong>Meeting:</strong> ${meetingTitle}</p>`,
      `<p style="margin:0 0 8px"><strong>Meeting Code:</strong> <span style="font-family:monospace;font-size:22px;font-weight:800;color:${PAL.accent};letter-spacing:0.15em">${meetingCode}</span></p>`,
      `</div>`,
      `<p style="margin:24px 0"><a href="${joinUrl}" style="display:inline-block;padding:14px 28px;background:${PAL.accent};color:${PAL.bg};font-weight:800;border-radius:4px;text-decoration:none;font-size:16px">Join RankWise Video Meeting ➔</a></p>`,
      `<p style="font-size:13px;opacity:0.8">Or navigate to <a href="${joinUrl}" style="color:${PAL.fg}">${joinUrl}</a> and enter code <strong>${meetingCode}</strong>.</p>`,
    ].join(""),
  );
  return { subject, html };
}

/** Welcome mail with OTP for confirmation (signup flow). */
export function welcomeOtpEmailTemplate(data: WelcomeOtpData): {
  subject: string;
  html: string;
} {
  const subject = `Welcome ${data.email} — please confirm your account (OTP)`;
  const html = emailShell(
    "Welcome to Interview Coach",
    [
      "<p>Hi,</p>",
      `<p>Your account with email ${data.email} has been created. Confirm it with this OTP (valid for 10 minutes):</p>`,
      `<p><strong style="font-size:28px;letter-spacing:0.2em;color:${PAL.accent};">${data.code}</strong></p>`,
      "<p>If you didn't create this account, ignore this email.</p>",
    ].join(""),
  );
  return { subject, html };
}
