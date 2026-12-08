import { describe, expect, it } from "vitest";

import {
  inviteEmailTemplate,
  interviewScoreEmailTemplate,
  welcomeOtpEmailTemplate,
} from "@/lib/mail/templates";

describe("email templates (design palette: --sky/#A8D7F7, --navy/#061B3D, --volt/#F4F500)", () => {
  it("invite email includes the interview code and link", () => {
    const { subject, html } = inviteEmailTemplate({
      code: "ABC12345",
      jdPreview: "A job description preview.",
      atsScore: 80,
      atsPass: true,
      inviteUrl: "http://localhost:3000/interview?code=ABC12345",
    });
    expect(subject).toContain("ABC12345");
    expect(html).toContain("#F4F500");
    expect(html).toContain("ABC12345");
    expect(html).toContain("http://localhost:3000/interview?code=ABC12345");
  });

  it("welcome OTP email includes the code", () => {
    const { subject, html } = welcomeOtpEmailTemplate({ email: "cand@example.com", code: "384712" });
    expect(subject).toContain("cand@example.com");
    expect(html).toContain("384712");
  });

  it("interview score email includes the score + metrics", () => {
    const { subject, html } = interviewScoreEmailTemplate({
      email: "cand@example.com",
      job: { title: "Backend Engineer", company: "Acme", level: "Mid" },
      score: 7,
      metrics: [{ name: "Job requirements & basics", points: 5 }],
      language: "node",
    });
    expect(subject).toContain("7");
    expect(html).toContain("Job requirements & basics");
  });
});
