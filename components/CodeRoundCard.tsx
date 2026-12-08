"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import type { QuestionRecordSchema } from "@/schemas/session";

interface CodeRoundResult {
  passRate: number;
  complexity: number;
  styleScore: number;
  output: string;
}

interface CodeRoundCardProps {
  question: QuestionRecordSchema;
  onRunCode: (code: string, tests: string) => void;
  result?: CodeRoundResult | null;
  disabled?: boolean;
  busy?: boolean;
}

export function CodeRoundCard({
  question,
  onRunCode,
  result,
  disabled,
  busy,
}: CodeRoundCardProps) {
  const [code, setCode] = useState(
    "// Write your production-ready solution here\nfunction solution(input) {\n  \n  return input;\n}",
  );
  const [tests, setTests] = useState(
    "// Test cases\nconsole.assert(solution(1) === 1, 'Test 1 Failed');\nconsole.log('All tests passed');",
  );
  const [activeTab, setActiveTab] = useState<"code" | "tests">("code");

  function run(): void {
    onRunCode(code, tests);
  }

  return (
    <Card className="card--elevated" style={{ padding: 0, overflow: "hidden" }}>
      {/* IDE Top Bar */}
      <div
        style={{
          background: "var(--navy-dark)",
          color: "#FFFFFF",
          padding: "12px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", gap: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#F43F5E" }} />
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#F59E0B" }} />
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#10B981" }} />
          </div>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 600 }}>
            solution.js · Live Code Sandbox
          </span>
        </div>

        {/* Tab switcher */}
        <div style={{ display: "flex", gap: 4 }}>
          <button
            type="button"
            onClick={() => setActiveTab("code")}
            style={{
              padding: "4px 12px",
              borderRadius: "4px",
              background: activeTab === "code" ? "rgba(255, 255, 255, 0.15)" : "transparent",
              color: activeTab === "code" ? "var(--volt)" : "#FFFFFF",
              border: "none",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Solution
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tests")}
            style={{
              padding: "4px 12px",
              borderRadius: "4px",
              background: activeTab === "tests" ? "rgba(255, 255, 255, 0.15)" : "transparent",
              color: activeTab === "tests" ? "var(--volt)" : "#FFFFFF",
              border: "none",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Test Harness
          </button>
        </div>
      </div>

      {/* Editor Body */}
      <div style={{ padding: 20 }}>
        {activeTab === "code" ? (
          <div>
            <textarea
              className="input"
              rows={14}
              placeholder="// Type your code here..."
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={disabled}
              aria-label="Code solution"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 13.5,
                lineHeight: 1.5,
                background: "#030D1E",
                color: "#E2F1FF",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                resize: "vertical",
              }}
            />
          </div>
        ) : (
          <div>
            <textarea
              className="input"
              rows={14}
              placeholder="// Test specifications..."
              value={tests}
              onChange={(e) => setTests(e.target.value)}
              disabled={disabled}
              aria-label="Test code"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 13.5,
                lineHeight: 1.5,
                background: "#030D1E",
                color: "#E2F1FF",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                resize: "vertical",
              }}
            />
          </div>
        )}

        {/* Action Bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 16,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <PrimaryButton disabled={disabled} loading={busy} onClick={run}>
            ▶ Run In Sandbox
          </PrimaryButton>

          {result && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Badge className={result.passRate === 1 ? "badge-emerald" : "badge-rose"}>
                Pass: {Math.round(result.passRate * 100)}%
              </Badge>
              <Badge className="badge-sky">Complexity: O(n^{result.complexity})</Badge>
              <Badge className="badge-volt">Style: {result.styleScore}/100</Badge>
            </div>
          )}
        </div>

        {/* Output Console */}
        {result?.output && (
          <div style={{ marginTop: 16 }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "var(--fg-muted)",
                marginBottom: 6,
                textTransform: "uppercase",
              }}
            >
              Execution Console
            </div>
            <pre
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 13,
                background: "#010712",
                color: "#A8D7F7",
                padding: "16px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-color)",
                overflowX: "auto",
                maxHeight: 220,
                margin: 0,
              }}
            >
              {result.output}
            </pre>
          </div>
        )}
      </div>
    </Card>
  );
}

export default CodeRoundCard;
