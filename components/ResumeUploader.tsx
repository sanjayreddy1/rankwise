"use client";

import { useEffect, useState, useRef, type DragEvent, type ChangeEvent } from "react";

interface ResumeUploaderProps {
  value: string;
  onChange: (text: string) => void;
  label?: string;
  required?: boolean;
  id?: string;
  compact?: boolean;
  placeholder?: string;
}

export function ResumeUploader({
  value,
  onChange,
  label = "Candidate Resume / CV",
  required = false,
  id = "resume-uploader",
  compact = false,
  placeholder = "Paste your resume, projects, and work history, or drop a PDF above...",
}: ResumeUploaderProps) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    charCount: number;
    isPdf: boolean;
    extractedVia?: "native" | "ocr";
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showManualEditor, setShowManualEditor] = useState(!value);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-dismiss errors after 5 seconds
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  async function handleFile(file: File) {
    if (!file) return;
    setLoading(true);
    setError(null);

    // If it's a plain text file, we can extract quickly on the client
    if (file.type === "text/plain" || file.name.endsWith(".txt") || file.name.endsWith(".md")) {
      try {
        const text = await file.text();
        if (text.trim().length > 0) {
          onChange(text.trim());
          setUploadedFile({
            name: file.name,
            charCount: text.length,
            isPdf: false,
          });
          setLoading(false);
          return;
        }
      } catch {
        // Fallback to server
      }
    }

    // For PDF and other documents, parse via the server endpoint
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/resume/parse", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.text) {
        onChange(data.text);
        setUploadedFile({
          name: data.filename || file.name,
          charCount: data.charCount || data.text.length,
          isPdf: !!data.isPdf,
          extractedVia: data.extractedVia,
        });
      } else {
        setError(
          data?.error?.message ??
          "Could not read text from this file. Please paste your resume text directly below.",
        );
        setShowManualEditor(true);
      }
    } catch {
      setError("Network error uploading resume. Please paste the text directly.");
      setShowManualEditor(true);
    } finally {
      setLoading(false);
    }
  }

  function onDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(true);
  }

  function onDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  }

  function onFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  }

  function clearFile() {
    setUploadedFile(null);
    onChange("");
    setError(null);
    setShowManualEditor(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <label className="uppercase-label" htmlFor={id}>
          {label} {required && <span style={{ color: "var(--crimson)" }}>*</span>}
        </label>
        {value.length > 0 && (
          <span className="text-12 muted">
            {value.length.toLocaleString()} characters
          </span>
        )}
      </div>

      {/* Hidden native input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.rtf"
        onChange={onFileInputChange}
        style={{ display: "none" }}
        id={`${id}-file`}
      />

      {/* Uploaded File State */}
      {uploadedFile ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: compact ? "10px 14px" : "14px 18px",
            background: "rgba(34, 197, 94, 0.08)",
            border: "1px solid rgba(34, 197, 94, 0.3)",
            borderRadius: "var(--radius-sm)",
            transition: "var(--transition)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <span style={{ fontSize: 24 }}>{uploadedFile.isPdf ? "📄" : "📝"}</span>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: 14,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  color: "var(--fg)",
                }}
              >
                {uploadedFile.name}
              </div>
              <div className="text-12" style={{ color: "var(--volt)" }}>
                ✓ {uploadedFile.charCount.toLocaleString()} characters extracted
                {uploadedFile.extractedVia === "ocr" ? " (via Gemini AI OCR Model)" : ""}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowManualEditor((prev) => !prev)}
              style={{ fontSize: 12, padding: "4px 10px", minHeight: 30 }}
            >
              {showManualEditor ? "Hide Text" : "Review Text"}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={clearFile}
              style={{ fontSize: 12, padding: "4px 10px", minHeight: 30, color: "var(--crimson)" }}
            >
              Replace
            </button>
          </div>
        </div>
      ) : (
        /* Dropzone / Upload Action */
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: dragging
              ? "2px dashed var(--volt)"
              : "1px dashed var(--border-color)",
            borderRadius: "var(--radius-sm)",
            padding: compact ? "14px" : "20px",
            textAlign: "center",
            background: dragging
              ? "rgba(163, 230, 53, 0.06)"
              : "var(--surface)",
            cursor: "pointer",
            transition: "all 0.2s ease",
          }}
        >
          {loading ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
              <span className="spinner" style={{ width: 18, height: 18 }} />
              <span style={{ fontSize: 13, color: "var(--volt)", fontWeight: 500 }}>
                Extracting text via Gemini AI OCR Model...
              </span>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <div style={{ fontSize: compact ? 20 : 26 }}>📤</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>
                Drop resume here or <span style={{ color: "var(--volt)", textDecoration: "underline" }}>browse files</span>
              </div>
              <div className="text-12 muted">
                Supports <strong>PDF</strong>, <strong>PNG/JPG</strong>, <strong>TXT</strong>, or <strong>Markdown</strong> (max 10MB)
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error Notice */}
      {error && (
        <div
          style={{
            fontSize: 12,
            color: "var(--crimson)",
            background: "rgba(244, 63, 94, 0.08)",
            padding: "8px 12px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid rgba(244, 63, 94, 0.2)",
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* Manual Textarea Preview/Editor */}
      {showManualEditor && (
        <div style={{ marginTop: 4 }}>
          <textarea
            id={id}
            className="input"
            rows={compact ? 4 : 6}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            required={required}
            style={{
              lineHeight: 1.5,
              fontFamily: "var(--font-sans)",
              fontSize: 13,
            }}
          />
        </div>
      )}
    </div>
  );
}
