import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";

import { extractTextFromPdf, parseResumeBuffer } from "@/lib/utils/pdfParser";

describe("pdfParser", () => {
  it("parses plain text and markdown resumes", () => {
    const textContent =
      "Alice Smith\nStaff Backend Engineer\nGo, Kubernetes, Redis";
    const res = parseResumeBuffer(Buffer.from(textContent, "utf-8"), "resume.txt");
    expect(res.isPdf).toBe(false);
    expect(res.text).toBe(textContent);
    expect(res.charCount).toBe(textContent.length);
  });

  it("extracts text from uncompressed PDF streams", () => {
    const rawPdf = `%PDF-1.4
1 0 obj
<< /Length 60 >>
stream
BT
/F1 12 Tf
(Jane Doe) Tj
[(Senior) -20 (Fullstack) -20 (Engineer)] TJ
ET
endstream
endobj`;
    const text = extractTextFromPdf(Buffer.from(rawPdf, "latin1"));
    expect(text).toContain("Jane Doe");
    expect(text).toContain("Senior Fullstack Engineer");
  });

  it("extracts text from FlateDecode compressed PDF streams", () => {
    const streamContent = `BT
/F1 14 Tf
(Bob Johnson) Tj
(Built distributed payment microservices in Node.js) Tj
ET`;
    const compressed = deflateSync(Buffer.from(streamContent, "latin1"));
    const prefix = Buffer.from(
      `%PDF-1.5
1 0 obj
<< /Filter /FlateDecode /Length ${compressed.length} >>
stream\r\n`,
      "latin1",
    );
    const suffix = Buffer.from("\r\nendstream\r\nendobj", "latin1");
    const fakePdf = Buffer.concat([prefix, compressed, suffix]);

    const res = parseResumeBuffer(fakePdf, "bob_resume.pdf");
    expect(res.isPdf).toBe(true);
    expect(res.text).toContain("Bob Johnson");
    expect(res.text).toContain("Built distributed payment microservices");
  });

  it("decodes hex strings and escapes in PDF streams", () => {
    // 416C6578 = "Alex"
    const hexStream = `BT
<416C6578> Tj
(Line with \\(parentheses\\) and \\n newline) Tj
ET`;
    const fakePdf = `%PDF-1.4
1 0 obj
<< /Length 100 >>
stream
${hexStream}
endstream
endobj`;
    const text = extractTextFromPdf(Buffer.from(fakePdf, "latin1"));
    expect(text).toContain("Alex");
    expect(text).toContain("Line with (parentheses) and");
  });

  it("handles empty or corrupt PDF gracefully without crashing", () => {
    const corrupt = Buffer.from("%PDF-1.4 corrupted garbage stream without endstream");
    const res = parseResumeBuffer(corrupt, "bad.pdf");
    expect(res.isPdf).toBe(true);
    expect(res.text).toBe("");
  });
});
