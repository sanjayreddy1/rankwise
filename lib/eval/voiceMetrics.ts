/** Voice input metrics (rules.md: filler words, pace, pauses — rules.md §4/§5). */
import type { VoiceMetricsRecord } from "@/lib/db/types";

export interface WordSegment {
  word: string;
  start?: number;
  end?: number;
}

export const FILLER_WORDS: ReadonlySet<string> = new Set([
  "um",
  "uh",
  "er",
  "ah",
  "hmm",
  "mmm",
  "like",
  "well",
  "so",
  "anyway",
  "basically",
  "actually",
  "oops",
  "okay",
]);

export interface VoiceMetricsInput {
  durationSec: number;
  text: string;
  words?: WordSegment[];
}

export function computeVoiceMetrics(
  input: VoiceMetricsInput,
): VoiceMetricsRecord {
  const words = input.text.split(/\s+/).filter((w) => w.length > 0);
  const wordCount = words.length;
  const durationSec = input.durationSec > 0 ? input.durationSec : 0;

  // Filler-word detection from the transcript (single-token heuristics).
  const fillerWords: string[] = [];
  for (const w of words) {
    const normalized = w.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (FILLER_WORDS.has(normalized)) fillerWords.push(normalized);
  }

  const fillerRate = wordCount > 0 ? fillerWords.length / wordCount : 0;

  // Pause detection from word timestamps (> 0.5s gap between consecutive words).
  let pauses = 0;
  if (Array.isArray(input.words) && input.words.length >= 2) {
    for (let i = 1; i < input.words.length; i++) {
      const prev = input.words[i - 1];
      const curr = input.words[i];
      if (
        prev &&
        curr &&
        prev.end !== undefined &&
        curr.start !== undefined &&
        curr.start - prev.end > 0.5
      ) {
        pauses += 1;
      }
    }
  }

  return {
    durationSec: Math.round(durationSec * 10) / 10,
    wordsPerMinute:
      durationSec > 0 && wordCount > 0
        ? Math.round((wordCount / durationSec) * 60)
        : 0,
    pauses,
    fillerWords,
    fillerRate: Math.round(fillerRate * 1000) / 1000,
  };
}
