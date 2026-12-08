"use client";

import type { TextareaHTMLAttributes } from "react";

export type IdeLanguage = "c" | "cpp" | "java" | "python";

export const IDE_LANGUAGES: Array<{ id: IdeLanguage; label: string }> = [
  { id: "c", label: "C" },
  { id: "cpp", label: "C++" },
  { id: "java", label: "Java" },
  { id: "python", label: "Python" },
];

const PLACEHOLDER: Record<IdeLanguage, string> = {
  c: "int main() { ... }",
  cpp: "#include <iostream>\nint main() { ... }",
  java: "public class Main { ... }",
  python: "def main(): ...",
};

interface IdeEditorProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  language: IdeLanguage;
  onLanguageChange: (language: IdeLanguage) => void;
}

/** The IDE: supports C, C++, Java and Python — monospace textarea with a language switcher. */
export function IdeEditor({
  language,
  onLanguageChange,
  ...rest
}: IdeEditorProps) {
  return (
    <div className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <select
          className="input"
          style={{ width: 176, cursor: "pointer" }}
          value={language}
          onChange={(e) => onLanguageChange(e.target.value as IdeLanguage)}
        >
          {IDE_LANGUAGES.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
        <span className="muted">Write your solution in the editor below.</span>
      </div>
      <textarea
        className="input"
        style={{
          minHeight: 440,
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          fontSize: 14,
        }}
        spellCheck={false}
        placeholder={PLACEHOLDER[language]}
        {...rest}
      />
    </div>
  );
}
