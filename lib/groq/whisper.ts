import { TypedError, ServiceUnavailableError } from "@/lib/errors";
import type { WordSegment } from "@/lib/eval/voiceMetrics";

export interface Transcription {
  text: string;
  durationSec: number;
  words: WordSegment[];
}

const TRANSCRIBE_URL = "https://api.groq.com/openai/v1/audio/transcriptions";

/** Groq Whisper transcription (lib/groq: rules.md — voice input). */
export async function transcribeAudio(audio: File): Promise<Transcription> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new ServiceUnavailableError("Groq API key is not configured");
  }

  const form = new FormData();
  form.append("file", audio);
  form.append(
    "model",
    process.env.GROQ_WHISPER_MODEL ?? "whisper-large-v3-turbo",
  );
  form.append("response_format", "verbose_json");

  const response = await fetch(TRANSCRIBE_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new TypedError(
      "LLM_ERROR",
      `Transcription failed (${response.status}): ${detail.slice(0, 300)}`,
      502,
    );
  }

  const data: unknown = await response.json();
  const d = data as {
    text?: string;
    duration?: number;
    words?: Array<{ word?: string; start?: number; end?: number }>;
    segments?: Array<{
      words?: Array<{ word?: string; start?: number; end?: number }>;
    }>;
  };

  const words: WordSegment[] = [];
  if (Array.isArray(d.words)) {
    for (const w of d.words)
      words.push({ word: w.word ?? "", start: w.start, end: w.end });
  } else if (Array.isArray(d.segments)) {
    for (const segment of d.segments) {
      for (const w of segment.words ?? []) {
        words.push({ word: w.word ?? "", start: w.start, end: w.end });
      }
    }
  }

  return {
    text: typeof d.text === "string" ? d.text : "",
    durationSec: typeof d.duration === "number" ? d.duration : 0,
    words,
  };
}
