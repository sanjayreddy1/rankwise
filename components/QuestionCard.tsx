import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { QuestionRecordSchema } from "@/schemas/session";

interface QuestionCardProps {
  question: QuestionRecordSchema | null;
  questionNumber?: number;
  totalQuestions?: number;
}

export function QuestionCard({ question, questionNumber, totalQuestions }: QuestionCardProps) {
  if (!question) {
    return (
      <Card className="card--elevated" style={{ padding: 32, textAlign: "center" }}>
        <div style={{ display: "inline-block", animation: "shimmer 1.5s infinite" }}>
          <span className="badge badge-volt">AI Generating Next Question...</span>
        </div>
      </Card>
    );
  }

  const isCoding = Boolean(question.code);

  return (
    <Card
      className="card--elevated"
      style={{
        padding: "28px 32px",
        borderLeft: "4px solid var(--volt)",
      }}
    >
      {/* Top Meta Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {questionNumber && (
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--fg-muted)",
              }}
            >
              Question {questionNumber} {totalQuestions ? `of ${totalQuestions}` : ""}
            </span>
          )}
          {question.difficulty && (
            <span
              className={`badge ${
                question.difficulty === "hard" || question.difficulty === "expert"
                  ? "badge-rose"
                  : "badge-sky"
              }`}
            >
              {question.difficulty.toUpperCase()}
            </span>
          )}
          {isCoding && <span className="badge badge-volt">💻 Interactive Code</span>}
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {question.role && <span className="badge">{question.role}</span>}
          {question.topic && <span className="badge badge-sky">{question.topic}</span>}
        </div>
      </div>

      {/* Question Prompt */}
      <h3
        style={{
          margin: "0 0 16px",
          fontSize: "20px",
          lineHeight: 1.5,
          fontWeight: 700,
          letterSpacing: "-0.015em",
        }}
      >
        {question.text}
      </h3>

      {/* Tags */}
      {question.tags && question.tags.length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
          {question.tags.map((t) => (
            <span key={t} className="badge" style={{ fontSize: 11 }}>
              #{t}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}

export default QuestionCard;
