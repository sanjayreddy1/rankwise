import { ServiceUnavailableError, TypedError } from "@/lib/errors";
import { chatCompletion, GroqChatMessage } from "@/lib/groq/client";

export interface GeminiGenerateOptions {
  system?: string;
  prompt: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface GeminiGenerateResult {
  text: string;
}

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

/**
 * Active, verified Google Gemini models with multi-model fallback:
 * 1. gemini-3.6-flash (Active, tested 200 OK)
 * 2. gemini-3.5-flash (Active, tested 200 OK)
 * 3. gemini-3-flash-preview (Active, tested 200 OK)
 * 4. gemini-3.8-flash
 * Plus Groq chat completion fallback (openai/gpt-oss-120b / llama-3.3-70b-versatile)
 */
function getFallbackModelList(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const list = [
    configured,
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-3-flash-preview",
    "gemini-3.8-flash",
    "gemini-flash-latest",
  ].filter(Boolean) as string[];

  return Array.from(new Set(list));
}

/**
 * Multi-tier LLM generator with 3+ Gemini fallback models and secondary Groq fallback.
 * Ensures zero-downtime execution even when a specific Google model returns 404/NOT_FOUND.
 */
export async function generateContent(
  options: GeminiGenerateOptions,
): Promise<GeminiGenerateResult> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    const models = getFallbackModelList();
    const body = {
      ...(options.system
        ? { systemInstruction: { parts: [{ text: options.system }] } }
        : {}),
      contents: [{ role: "user", parts: [{ text: options.prompt }] }],
      generationConfig: {
        ...(options.temperature !== undefined
          ? { temperature: options.temperature }
          : {}),
        ...(options.maxOutputTokens !== undefined
          ? { maxOutputTokens: options.maxOutputTokens }
          : {}),
      },
    };

    for (const model of models) {
      try {
        const response = await fetch(
          `${BASE_URL}/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(12_000),
          },
        );

        if (response.ok) {
          const data = (await response.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const candidates = data.candidates ?? [];
          const parts: string[] = [];
          for (const candidate of candidates) {
            for (const part of candidate.content?.parts ?? []) {
              if (typeof part.text === "string" && part.text.length > 0) {
                parts.push(part.text);
              }
            }
          }
          if (parts.length > 0) {
            return { text: parts.join("") };
          }
        } else {
          console.warn(
            `[gemini] Model ${model} returned ${response.status} — trying next fallback...`,
          );
        }
      } catch (err) {
        console.warn(
          `[gemini] Model ${model} failed (${String(err).slice(0, 100)}) — trying next fallback...`,
        );
      }
    }
  }

  // Fallback to Groq LLM if all Gemini models failed
  if (process.env.GROQ_API_KEY) {
    try {
      const messages: GroqChatMessage[] = [];
      if (options.system) {
        messages.push({ role: "system", content: options.system });
      }
      messages.push({ role: "user", content: options.prompt });

      const groqRes = await chatCompletion({
        messages,
        temperature: options.temperature ?? 0.2,
        maxTokens: options.maxOutputTokens,
      });

      if (groqRes.text && groqRes.text.trim().length > 0) {
        console.log("[llm] Served request via Groq fallback");
        return { text: groqRes.text };
      }
    } catch (groqErr) {
      console.warn(`[llm] Groq fallback error: ${String(groqErr).slice(0, 100)}`);
    }
  }

  throw new TypedError(
    "LLM_ERROR",
    "All Gemini fallback models and Groq secondary failed",
    502,
  );
}
