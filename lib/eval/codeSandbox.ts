/**
 * Code Round sandbox (rules.md §4; security.md §6).
 *
 * Submitted code runs ONLY inside an isolated sandbox: a Docker container
 * with no network access, read-only-ish constraints, memory/CPU/process/time
 * limits, and only the supported languages. Requires Docker to be running
 * (docker.io/Docker Desktop) — `docker run --rm` creates a fresh container per run.
 */
import { spawn } from "node:child_process";

import { SandboxError } from "@/lib/errors";

export interface CodeSandboxInput {
  language: "node" | "python";
  code: string;
  tests: string;
  timeoutMs?: number;
}

export interface CodeSandboxResult {
  /** Pass rate as a fraction (0–1). */
  passRate: number;
  passed: number;
  total: number;
  /** Combined stdout/stderr tail (≤ 2000 chars). */
  output: string;
  durationMs: number;
  complexity: number;
  styleScore: number;
}

interface RunOutcome {
  exitCode: number;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  durationMs: number;
}

const SANDBOX_IMAGE: Record<CodeSandboxInput["language"], string> = {
  node: "node:20-alpine",
  python: "python:3.12-alpine",
};

/** Cyclomatic-ish complexity heuristic (rules.md: report complexity). */
export function estimateComplexity(code: string): number {
  const matches =
    code.match(/\b(if|else\s+if|for|while|case\b|catch|&&|\|\||\?)\b/g) ?? [];
  return 1 + matches.length;
}

/** Style heuristic (rules.md: report style): long lines, trailing whitespace, tabs. */
export function estimateStyleScore(code: string): number {
  let score = 100;
  for (const line of code.split("\n")) {
    const trimmed = line.trim();
    if (trimmed === "" || trimmed.startsWith("//") || trimmed.startsWith("#"))
      continue;
    if (line.length > 80) score -= 5;
    if (/\s$/.test(line)) score -= 3;
    if (line.includes("\t")) score -= 2;
  }
  return Math.max(0, Math.min(100, score));
}

function runDocker(
  input: CodeSandboxInput,
  timeoutMs: number,
): Promise<RunOutcome> {
  return new Promise((resolve, reject) => {
    const image = SANDBOX_IMAGE[input.language];
    const timeoutSec = Math.ceil(timeoutMs / 1000);
    const script =
      input.language === "node"
        ? [
            `cat > main.js <<'SANDBOX_EOF'`,
            input.code,
            `SANDBOX_EOF`,
            `cat > tests.js <<'SANDBOX_EOF'`,
            input.tests,
            `SANDBOX_EOF`,
            `timeout ${timeoutSec}s node --test`,
          ].join("\n")
        : [
            `cat > main.py <<'SANDBOX_EOF'`,
            input.code,
            `SANDBOX_EOF`,
            `cat > tests.py <<'SANDBOX_EOF'`,
            input.tests,
            `SANDBOX_EOF`,
            `timeout ${timeoutSec}s python3 tests.py`,
          ].join("\n");

    const args = [
      "run",
      "--rm",
      "--network",
      "none",
      "-i",
      "-m",
      "256m",
      "--cpus",
      "2",
      "--pids-limit",
      "64",
      image,
      "sh",
      "-c",
      script,
    ];

    const startedAt = Date.now();
    const child = spawn("docker", args, { stdio: ["pipe", "pipe", "pipe"] });

    let stdout = "";
    let stderr = "";
    let timedOut = false;
    child.stdout?.on("data", (d: Buffer) => {
      stdout += d.toString();
    });
    child.stderr?.on("data", (d: Buffer) => {
      stderr += d.toString();
    });

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs + 2000);

    child.on("error", (err: Error) => {
      clearTimeout(timer);
      reject(new SandboxError(`Failed to run sandbox: ${err.message}`));
    });
    child.on("close", (code: number | null) => {
      clearTimeout(timer);
      resolve({
        exitCode: code ?? -1,
        stdout,
        stderr,
        timedOut,
        durationMs: Date.now() - startedAt,
      });
    });
    child.stdin?.end();
  });
}

/** Parse `node --test` output: count passing/failing markers. */
function parseNodeTestOutput(stdout: string): {
  passed: number;
  failed: number;
} {
  let passed = 0;
  let failed = 0;
  for (const line of stdout.split(/\r?\n/)) {
    if (/✔/.test(line) || /\bok\s+\d+\s+-/.test(line)) passed += 1;
    else if (/✖|not ok\s+\d+/.test(line)) failed += 1;
  }
  return { passed, failed };
}

export async function runCodeSandbox(
  input: CodeSandboxInput,
): Promise<CodeSandboxResult> {
  const timeoutMs = input.timeoutMs ?? 10_000;
  const outcome = await runDocker(input, timeoutMs);
  const output = (outcome.stdout + outcome.stderr).slice(-2000);
  const complexity = estimateComplexity(input.code);
  const styleScore = estimateStyleScore(input.code);

  if (outcome.timedOut) {
    return {
      passRate: 0,
      passed: 0,
      total: 1,
      output: `${output}\n[timeout: exceeded ${timeoutMs}ms]`,
      durationMs: outcome.durationMs,
      complexity,
      styleScore,
    };
  }

  if (input.language === "node") {
    const { passed, failed } = parseNodeTestOutput(outcome.stdout);
    const total = passed + failed;
    if (total > 0) {
      const p = Math.round((passed / total) * 100) / 100;
      return {
        passRate: p,
        passed,
        total,
        output,
        durationMs: outcome.durationMs,
        complexity,
        styleScore,
      };
    }
    const ok = outcome.exitCode === 0;
    return {
      passRate: ok ? 1 : 0,
      passed: ok ? 1 : 0,
      total: 1,
      output,
      durationMs: outcome.durationMs,
      complexity,
      styleScore,
    };
  }

  const ok = outcome.exitCode === 0;
  return {
    passRate: ok ? 1 : 0,
    passed: ok ? 1 : 0,
    total: 1,
    output,
    durationMs: outcome.durationMs,
    complexity,
    styleScore,
  };
}
