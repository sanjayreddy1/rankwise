import { describe, expect, it } from "vitest";

import {
  semanticResumeAnalysisFallback,
  analyzeResume,
} from "@/lib/gemini/resumeAnalysis";

describe("ATS Resume Analysis & Matching", () => {
  const sampleJd = `
    Looking for a Senior Software Engineer with strong experience in:
    - Python (FastAPI/Django)
    - REST APIs and Microservices
    - PostgreSQL / SQL database design
    - Data Structures & Algorithms
    - API Testing with PyTest
    - AWS cloud deployment (EC2, S3, Lambda)
    - Docker containerization
    - Distributed Systems and High Scalability
    - Payment Infrastructure (Stripe, Billing)
  `;

  const sampleResume = `
    Jane Doe - Senior Backend Engineer
    Experience:
    Built high-scale REST APIs in Python using FastAPI and PostgreSQL.
    Architected relational databases, wrote complex SQL queries, and implemented caching.
    Comprehensive API Testing experience using PyTest and Jest for 95% test coverage.
    Containerized microservices using Docker and deployed workloads on AWS EC2 and S3.
    Strong foundation in Data Structures & Algorithms, optimizing query performance by 40%.
  `;

  it("semanticResumeAnalysisFallback generates a detailed requirement table with matches and missing points", () => {
    const result = semanticResumeAnalysisFallback(sampleResume, sampleJd);

    expect(result.atsScore).toBeGreaterThanOrEqual(50);
    expect(result.atsPass).toBe(result.atsScore >= 60);
    expect(result.summary).toBeTruthy();
    expect(result.matchedPoints.length).toBeGreaterThan(0);
    expect(result.missingPoints.length).toBeGreaterThan(0);
    expect(result.requirementsTable.length).toBeGreaterThanOrEqual(5);

    // Verify requirements table structure
    const pythonMatch = result.requirementsTable.find(
      (r) => r.requirement === "Python",
    );
    expect(pythonMatch).toBeDefined();
    expect(["Strong match", "Match"]).toContain(pythonMatch?.status);

    const paymentMatch = result.requirementsTable.find(
      (r) => r.requirement === "Payment Infrastructure",
    );
    expect(paymentMatch).toBeDefined();
    expect(["Limited evidence", "Not demonstrated"]).toContain(
      paymentMatch?.status,
    );
  });

  it("analyzeResume produces non-null analysis even without external API", async () => {
    const result = await analyzeResume(sampleResume, {
      jd: sampleJd,
      role: "Senior Software Engineer",
    });

    expect(result.atsScore).toBeGreaterThanOrEqual(0);
    expect(result.requirementsTable).toBeDefined();
    expect(result.requirementsTable.length).toBeGreaterThan(0);
    expect(result.matchedPoints).toBeDefined();
    expect(result.missingPoints).toBeDefined();
  }, 15000);
});
