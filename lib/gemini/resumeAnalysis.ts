import { z } from "zod";

import { generateContent } from "@/lib/gemini/client";
import { parseWithSchema } from "@/lib/utils/parseJson";

/** People whose resume passes the ATS threshold are scheduled an interview. */
export const ATS_PASS_THRESHOLD = 60;

export type MatchStatus =
  | "Strong match"
  | "Match"
  | "Limited evidence"
  | "Not demonstrated";

export interface JdRequirementMatch {
  requirement: string;
  status: MatchStatus;
  evidence?: string;
}

export interface ResumeAnalysis {
  atsScore: number;
  atsPass: boolean;
  summary: string;
  matchedPoints: string[];
  missingPoints: string[];
  missingKeywords: string[];
  requirementsTable: JdRequirementMatch[];
}

const RESUME_ANALYSIS_SCHEMA = z.object({
  atsScore: z.number().int().min(0).max(100),
  summary: z.string().default(""),
  matchedPoints: z.array(z.string()).default([]),
  missingPoints: z.array(z.string()).default([]),
  missingKeywords: z.array(z.string()).default([]),
  requirementsTable: z
    .array(
      z.object({
        requirement: z.string(),
        status: z.enum([
          "Strong match",
          "Match",
          "Limited evidence",
          "Not demonstrated",
        ]),
        evidence: z.string().optional(),
      }),
    )
    .default([]),
});

/** Canonical skill catalog for heuristic matching and requirement extraction. */
const TECHNICAL_TAXONOMY: Array<{
  name: string;
  aliases: string[];
  evidenceTerms: string[];
}> = [
  { name: "Python", aliases: ["python", "django", "flask", "fastapi", "numpy", "pandas"], evidenceTerms: ["python", "fastapi", "flask", "django"] },
  { name: "REST APIs", aliases: ["rest", "restful", "api", "apis", "endpoints"], evidenceTerms: ["rest", "api", "json", "http"] },
  { name: "PostgreSQL / SQL", aliases: ["postgres", "postgresql", "sql", "mysql", "rdbms", "database", "relational"], evidenceTerms: ["postgres", "sql", "queries", "database"] },
  { name: "Data Structures & Algorithms", aliases: ["dsa", "algorithms", "data structures", "algorithmic", "leetcode", "problem solving"], evidenceTerms: ["algorithm", "complexity", "optimization", "data structures"] },
  { name: "API Testing", aliases: ["api testing", "postman", "jest", "pytest", "unit testing", "integration testing", "cypress"], evidenceTerms: ["testing", "test", "postman", "junit", "pytest", "jest"] },
  { name: "AWS", aliases: ["aws", "amazon web services", "ec2", "s3", "lambda", "cloud"], evidenceTerms: ["aws", "s3", "ec2", "lambda"] },
  { name: "Docker", aliases: ["docker", "container", "containers", "containerization", "dockerfile"], evidenceTerms: ["docker", "container", "compose"] },
  { name: "Distributed Systems", aliases: ["distributed systems", "distributed", "microservices", "concurrency", "scalability", "kafka", "rabbitmq"], evidenceTerms: ["distributed", "scale", "kafka", "consensus", "cluster"] },
  { name: "Payment Infrastructure", aliases: ["payment", "payments", "stripe", "billing", "fintech", "checkout", "paypal", "gateway"], evidenceTerms: ["payment", "stripe", "billing", "checkout", "invoice"] },
  { name: "TypeScript / JavaScript", aliases: ["typescript", "javascript", "ts", "js", "node", "nodejs"], evidenceTerms: ["typescript", "javascript", "node"] },
  { name: "React / Frontend", aliases: ["react", "nextjs", "next.js", "frontend", "html", "css", "tailwind"], evidenceTerms: ["react", "next", "frontend", "ui"] },
  { name: "Kubernetes", aliases: ["kubernetes", "k8s", "helm", "orchestration"], evidenceTerms: ["kubernetes", "k8s", "pod"] },
  { name: "CI/CD & DevOps", aliases: ["ci/cd", "github actions", "gitlab ci", "jenkins", "devops", "pipeline"], evidenceTerms: ["pipeline", "ci/cd", "deployment", "github actions"] },
  { name: "Redis / Caching", aliases: ["redis", "cache", "caching", "memcached"], evidenceTerms: ["redis", "cache", "key-value"] },
  { name: "System Design", aliases: ["system design", "architecture", "high level design", "scalability"], evidenceTerms: ["architecture", "system design", "scale", "modular"] },
];

/**
 * Heuristic semantic analyzer that compares resume against JD requirements.
 * Used as a zero-fail fallback when LLM models are exhausted or offline.
 */
export function semanticResumeAnalysisFallback(
  resumeText: string,
  jdText: string,
): ResumeAnalysis {
  const resumeLower = resumeText.toLowerCase();
  const jdLower = jdText.toLowerCase();

  // 1. Identify which skills from taxonomy are mentioned or relevant to the JD
  let relevantTaxonomy = TECHNICAL_TAXONOMY.filter((t) =>
    t.aliases.some((alias) => jdLower.includes(alias)),
  );

  // If JD is short or generic, provide standard software engineering requirements
  if (relevantTaxonomy.length < 5) {
    relevantTaxonomy = TECHNICAL_TAXONOMY.slice(0, 9);
  }

  const table: JdRequirementMatch[] = [];
  const matchedPoints: string[] = [];
  const missingPoints: string[] = [];
  const missingKeywords: string[] = [];

  let weightedScoreSum = 0;

  for (const item of relevantTaxonomy) {
    let matchCount = 0;
    for (const alias of item.aliases) {
      const regex = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
      const matches = resumeLower.match(regex);
      if (matches) matchCount += matches.length;
    }

    let status: MatchStatus = "Not demonstrated";
    let evidence = "No explicit mentions found in candidate resume.";

    if (matchCount >= 3 || (matchCount >= 1 && resumeLower.includes("senior") || resumeLower.includes("lead"))) {
      status = "Strong match";
      evidence = `Multiple references and application context identified (${matchCount} mentions).`;
      weightedScoreSum += 100;
      matchedPoints.push(`Strong proficiency and practical experience with ${item.name}.`);
    } else if (matchCount >= 1) {
      status = "Match";
      evidence = `Demonstrated relevant exposure and usage of ${item.name}.`;
      weightedScoreSum += 75;
      matchedPoints.push(`Demonstrated knowledge of ${item.name}.`);
    } else {
      // Check for partial/evidence terms
      const partialEvidence = item.evidenceTerms.some((term) => resumeLower.includes(term));
      if (partialEvidence) {
        status = "Limited evidence";
        evidence = `Adjacent skills mentioned, but deep production experience with ${item.name} is limited.`;
        weightedScoreSum += 35;
        missingPoints.push(`Limited direct production depth in ${item.name}.`);
        missingKeywords.push(item.name);
      } else {
        status = "Not demonstrated";
        evidence = `No direct or indirect evidence for ${item.name} present in candidate resume.`;
        weightedScoreSum += 0;
        missingPoints.push(`Missing core qualification: ${item.name}.`);
        missingKeywords.push(item.name);
      }
    }

    table.push({
      requirement: item.name,
      status,
      evidence,
    });
  }

  const totalItems = relevantTaxonomy.length || 1;
  const computedScore = Math.min(100, Math.max(0, Math.round(weightedScoreSum / totalItems)));
  const atsPass = computedScore >= ATS_PASS_THRESHOLD;

  const topMatches = matchedPoints.slice(0, 3).map((p) => p.replace("Strong proficiency and practical experience with ", "").replace("Demonstrated knowledge of ", "")).join(", ");
  const topMissing = missingPoints.slice(0, 2).map((p) => p.replace("Missing core qualification: ", "").replace("Limited direct production depth in ", "")).join(" & ");

  const summary = atsPass
    ? `Strong technical match with demonstrated competency in ${topMatches || "core engineering areas"}. Candidate satisfies essential role criteria${topMissing ? ` with growth opportunities in ${topMissing}` : ""}.`
    : `Candidate possesses foundational skills but lacks demonstrated experience in critical requirements such as ${topMissing || "key architectural areas"}. Recommended for review or upskilling.`;

  return {
    atsScore: computedScore,
    atsPass,
    summary,
    matchedPoints: matchedPoints.slice(0, 6),
    missingPoints: missingPoints.slice(0, 6),
    missingKeywords: missingKeywords.slice(0, 8),
    requirementsTable: table,
  };
}

/**
 * ATS scanner (security.md + prod.md: people who pass the ATS are scheduled
 * for an interview). Uses Gemini / Groq with 3+ fallbacks and heuristic safety net.
 */
export async function analyzeResume(
  resumeText: string,
  ctx: { jd: string; role: string },
): Promise<ResumeAnalysis> {
  const prompt = [
    "You are an expert technical recruitment and ATS (Applicant Tracking System) reviewer.",
    "Perform a detailed analysis comparing the candidate's resume against the Job Description (JD).",
    "",
    "Instructions:",
    "1. Extract the 7 to 12 most important technical and domain requirements from the JD (e.g. Python, REST APIs, PostgreSQL / SQL, Data Structures & Algorithms, API Testing, AWS, Docker, Distributed Systems, Payment Infrastructure, etc.).",
    "2. For each requirement, determine the match status in the resume strictly as one of:",
    "   - 'Strong match': Deep evidence and hands-on experience present in projects/experience.",
    "   - 'Match': Good evidence and relevant usage present.",
    "   - 'Limited evidence': Mentioned superficially or only adjacent concepts found.",
    "   - 'Not demonstrated': No evidence found in resume.",
    "3. Compute an overall atsScore between 0 and 100 based on core requirements coverage.",
    "4. List matchedPoints: 3-5 specific strength statements.",
    "5. List missingPoints: 3-5 gap or missing requirement statements.",
    "6. List missingKeywords: up to 8 technical keywords missing in the resume.",
    "7. Write a concise 2-3 sentence executive summary.",
    "",
    "Output ONLY valid JSON matching this schema:",
    JSON.stringify({
      atsScore: 82,
      summary: "...",
      matchedPoints: ["..."],
      missingPoints: ["..."],
      missingKeywords: ["..."],
      requirementsTable: [
        {
          requirement: "Python",
          status: "Strong match",
          evidence: "Extensive backend API development",
        },
      ],
    }),
  ].join("\n");

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const { text } = await generateContent({
        system:
          "You are an objective, rigorous ATS scoring engine. Output ONLY raw JSON.",
        prompt: `${prompt}\n\nJob Description:\n${ctx.jd}\n\nRole: ${ctx.role}\n\nCandidate Resume:\n${resumeText.slice(0, 15000)}`,
        temperature: 0.2,
      });

      const parsed = parseWithSchema(text, RESUME_ANALYSIS_SCHEMA);
      if (parsed.requirementsTable.length > 0) {
        return {
          atsScore: parsed.atsScore,
          atsPass: parsed.atsScore >= ATS_PASS_THRESHOLD,
          summary: parsed.summary,
          matchedPoints: parsed.matchedPoints,
          missingPoints: parsed.missingPoints,
          missingKeywords: parsed.missingKeywords,
          requirementsTable: parsed.requirementsTable,
        };
      }
    } catch (err) {
      console.warn(`[ats] LLM analysis attempt ${attempt + 1} failed: ${String(err).slice(0, 150)}`);
    }
  }

  // Zero-fail fallback: semantic analysis engine
  console.log("[ats] Falling back to semantic heuristic match engine");
  return semanticResumeAnalysisFallback(resumeText, ctx.jd);
}
