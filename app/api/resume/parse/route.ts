import { NextRequest } from "next/server";

import {
  respondWithError,
  respondWithJson,
} from "@/lib/api/respondWithError";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { ValidationError } from "@/lib/errors";
import { parseResumeBuffer } from "@/lib/utils/pdfParser";
import { extractTextWithOcr } from "@/lib/utils/ocrExtractor";

export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * POST /api/resume/parse — extracts clean text from uploaded PDF, image, TXT, or MD resume.
 * Uses native decompression with automated fallback to the best Gemini Vision OCR model
 * for scanned PDFs, Canva templates, flattened images, and complex layouts.
 */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      throw new ValidationError(
        "Please upload a valid resume file (PDF, PNG, JPG, TXT, or MD)",
      );
    }

    const blob = file as File;
    if (blob.size > MAX_FILE_SIZE) {
      throw new ValidationError("Resume file exceeds 10MB limit");
    }

    const arrayBuffer = await blob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const filename = blob.name || "resume.pdf";
    const lower = filename.toLowerCase();

    const isImage =
      lower.endsWith(".png") ||
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      lower.endsWith(".webp");

    const mimeType = isImage
      ? lower.endsWith(".png")
        ? "image/png"
        : "image/jpeg"
      : "application/pdf";

    let text = "";
    let extractedVia: "native" | "ocr" = "native";

    // 1. Use local OCR from `ocr/` folder (EasyOCR + pypdf) as primary extractor for PDFs and images
    if (isImage || lower.endsWith(".pdf")) {
      const ocrText = await extractTextWithOcr(buffer, mimeType, filename);
      if (ocrText && ocrText.length > 0) {
        text = ocrText;
        extractedVia = "ocr";
      }
    }

    // 2. If OCR returned sparse/empty text on a non-image document, attempt native stream extraction
    if (!isImage && text.length < 60) {
      const parsed = parseResumeBuffer(buffer, filename);
      if (parsed.text && parsed.text.length > text.length) {
        text = parsed.text;
        extractedVia = "native";
      }
    }

    if (text.length === 0) {
      throw new ValidationError(
        "Could not extract readable text from this file. Please verify the document is not password-protected, or paste the text directly.",
      );
    }

    return respondWithJson({
      ok: true,
      text,
      filename,
      charCount: text.length,
      isPdf: !isImage,
      extractedVia,
    });
  } catch (err) {
    return respondWithError(err);
  }
}
