import { ServiceUnavailableError, TypedError } from "@/lib/errors";

export interface GroqChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GroqChatOptions {
  messages: GroqChatMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface GroqChatResult {
  text: string;
}

const CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

export interface GroqChatOptionsStream extends GroqChatOptions {
  stream?: true;
}

/**
 * Groq chat completion (lib/groq: fast dialogue turns).
 * security.md: keys are server-side only, never sent to the browser.
 */
export async function chatCompletion(
  options: GroqChatOptions,
): Promise<GroqChatResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new ServiceUnavailableError("Groq API key is not configured");
  }

  const body = {
    model: options.model ?? process.env.GROQ_MODEL ?? "openai/gpt-oss-120b",
    messages: options.messages,
    ...(options.temperature !== undefined
      ? { temperature: options.temperature }
      : {}),
    ...(options.maxTokens ? { max_tokens: options.maxTokens } : {}),
  };

  const response = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(options.timeoutMs ?? 20_000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new TypedError(
      "LLM_ERROR",
      `Groq chat failed (${response.status}): ${detail.slice(0, 300)}`,
      502,
    );
  }

  const data: unknown = await response.json();
  const choices =
    (data as { choices?: Array<{ message?: { content?: string | null } }> })
      .choices ?? [];
  return { text: choices[0]?.message?.content ?? "" };
}

/** Streaming variant: returns the raw Groq SSE response for `streamGroqText`. */
export async function streamChatCompletion(
  options: GroqChatOptions,
): Promise<Response> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new ServiceUnavailableError("Groq API key is not configured");
  }

  const body = {
    model: options.model ?? process.env.GROQ_MODEL ?? "openai/gpt-oss-120b",
    messages: options.messages,
    stream: true,
    ...(options.temperature !== undefined
      ? { temperature: options.temperature }
      : {}),
    ...(options.maxTokens ? { max_tokens: options.maxTokens } : {}),
  };

  const response = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(options.timeoutMs ?? 20_000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new TypedError(
      "LLM_ERROR",
      `Groq chat failed (${response.status}): ${detail.slice(0, 300)}`,
      502,
    );
  }
  return response;
}
