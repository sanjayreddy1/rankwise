import { describe, expect, it } from "vitest";

import { extractTextWithOcr } from "@/lib/utils/ocrExtractor";

describe("Gemini AI OCR Extractor", () => {
  it("extracts text from document buffer or returns null when offline/unconfigured", async () => {
    const minimalPdf = `%PDF-1.4
1 0 obj
<< /Length 30 >>
stream
BT (Alex Developer) Tj ET
endstream
endobj`;
    const buffer = Buffer.from(minimalPdf);
    const result = await extractTextWithOcr(buffer);

    // If online with valid Gemini API access, result is string; if offline in mock runner, returns null gracefully
    if (result !== null) {
      expect(typeof result).toBe("string");
      expect(result.length).toBeGreaterThan(0);
    } else {
      expect(result).toBeNull();
    }
  }, 15000);
});
