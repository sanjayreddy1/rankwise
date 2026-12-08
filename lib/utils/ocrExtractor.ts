import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

const OCR_MODELS = [
  process.env.GEMINI_MODEL?.trim(),
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3-flash-preview",
].filter(Boolean) as string[];

function resolvePythonBin(): string {
  const candidates = [
    process.env.OCR_PYTHON_PATH?.trim(),
    "C:\\Program Files\\Python310\\python.exe",
    "python3",
    "python",
    "py",
  ].filter(Boolean) as string[];

  for (const bin of candidates) {
    if (bin.includes("\\") || bin.includes("/")) {
      if (existsSync(bin)) return bin;
    } else {
      return bin;
    }
  }
  return "python";
}

/**
 * Runs the local EasyOCR + pypdf extractor from the project's `ocr/` folder.
 */
export async function extractTextWithLocalOcr(
  buffer: Buffer,
  filename = "resume.pdf",
): Promise<{ text: string; method: string } | null> {
  const scriptPath = path.resolve(process.cwd(), "ocr", "ocr_extractor.py");
  if (!existsSync(scriptPath)) {
    return null;
  }

  const ext = path.extname(filename) || ".pdf";
  const tmpFile = path.join(
    os.tmpdir(),
    `rankwise-ocr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`,
  );

  try {
    await writeFile(tmpFile, buffer);
    const pythonBin = resolvePythonBin();
    const { stdout } = await execFileAsync(pythonBin, [scriptPath, tmpFile], {
      timeout: 45_000,
      maxBuffer: 4 * 1024 * 1024,
    });

    const parsed = JSON.parse(stdout.trim()) as {
      ok?: boolean;
      text?: string;
      method?: string;
      error?: string;
    };

    if (parsed.ok && typeof parsed.text === "string" && parsed.text.trim().length > 0) {
      console.log(
        `[ocr/local] Extracted ${parsed.text.trim().length} characters via ${parsed.method ?? "easyocr"}`,
      );
      return { text: parsed.text.trim(), method: parsed.method ?? "easyocr" };
    }
    if (parsed.error) {
      console.warn(`[ocr/local] Local OCR returned error: ${parsed.error}`);
    }
  } catch (err) {
    console.warn(`[ocr/local] Failed to execute ocr/ocr_extractor.py: ${String(err).slice(0, 160)}`);
  } finally {
    await unlink(tmpFile).catch(() => undefined);
  }

  return null;
}

/**
 * Fallback multimodal document OCR using Gemini Vision / Document API.
 */
export async function extractTextWithGeminiOcr(
  buffer: Buffer,
  mimeType = "application/pdf",
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const base64Data = buffer.toString("base64");
  const uniqueModels = Array.from(new Set(OCR_MODELS));

  const prompt = [
    "You are an expert Optical Character Recognition (OCR) and technical resume transcription engine.",
    "Transcribe all text from this uploaded document with 100% fidelity.",
    "Preserve:",
    "- Candidate name, email, phone, location, and social/GitHub/portfolio links",
    "- Section headings (Experience, Education, Projects, Skills, Certifications)",
    "- Job titles, company names, dates of employment, and bullet points",
    "- Technical skills, programming languages, frameworks, databases, cloud tools, and libraries",
    "Do NOT summarize, truncate, or omit any text. Output only the verbatim extracted document text.",
  ].join("\n");

  const body = {
    contents: [
      {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          {
            text: prompt,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 8192,
    },
  };

  for (const model of uniqueModels) {
    try {
      const response = await fetch(
        `${BASE_URL}/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(25_000),
        },
      );

      if (response.ok) {
        const data = (await response.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };

        const parts: string[] = [];
        for (const candidate of data.candidates ?? []) {
          for (const part of candidate.content?.parts ?? []) {
            if (typeof part.text === "string" && part.text.length > 0) {
              parts.push(part.text);
            }
          }
        }

        const fullText = parts.join("").trim();
        if (fullText.length > 20) {
          console.log(`[ocr/gemini] Successfully extracted ${fullText.length} characters using ${model}`);
          return fullText;
        }
      } else {
        console.warn(`[ocr/gemini] Model ${model} returned status ${response.status}`);
      }
    } catch (err) {
      console.warn(`[ocr/gemini] Model ${model} extraction failed: ${String(err).slice(0, 120)}`);
    }
  }

  return null;
}

/**
 * Extracts text using the local `ocr/` folder (EasyOCR + pypdf) first,
 * falling back to Gemini Vision OCR if local extraction yields sparse or empty text.
 */
export async function extractTextWithOcr(
  buffer: Buffer,
  mimeType = "application/pdf",
  filename?: string,
): Promise<string | null> {
  const defaultName = mimeType.startsWith("image/")
    ? `resume.${mimeType.split("/")[1] || "png"}`
    : "resume.pdf";
  const localResult = await extractTextWithLocalOcr(buffer, filename ?? defaultName);
  if (localResult && localResult.text.length >= 40) {
    return localResult.text;
  }

  const geminiText = await extractTextWithGeminiOcr(buffer, mimeType);
  if (geminiText && geminiText.length > (localResult?.text.length ?? 0)) {
    return geminiText;
  }

  return localResult?.text ?? null;
}
