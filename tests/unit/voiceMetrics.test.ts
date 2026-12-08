import { describe, expect, it } from "vitest";

import { computeVoiceMetrics, FILLER_WORDS } from "@/lib/eval/voiceMetrics";

describe("voice metrics (filler words, pace, pauses)", () => {
  it("computes words per minute", () => {
    const m = computeVoiceMetrics({ durationSec: 60, text: "a b c d e" });
    expect(m.wordsPerMinute).toBe(5);
  });

  it("counts filler words and rate", () => {
    const m = computeVoiceMetrics({
      durationSec: 10,
      text: "um hello like this is uh good",
    });
    expect(m.fillerWords).toEqual(["um", "like", "uh"]);
    expect(m.fillerRate).toBeCloseTo(3 / 7, 3);
    expect(m.pauses).toBe(0);
  });

  it("detects pauses from word timestamps", () => {
    const m = computeVoiceMetrics({
      durationSec: 10,
      text: "a b c d",
      words: [
        { word: "a", start: 0, end: 0.5 },
        { word: "b", start: 0.5, end: 1.0 },
        { word: "c", start: 3.0, end: 3.5 },
        { word: "d", start: 3.5, end: 4.0 },
      ],
    });
    expect(m.pauses).toBe(1);
  });

  it("returns zero metrics for empty input", () => {
    const m = computeVoiceMetrics({ durationSec: 0, text: "" });
    expect(m.wordsPerMinute).toBe(0);
    expect(m.fillerWords).toEqual([]);
    expect(m.pauses).toBe(0);
    expect(m.durationSec).toBe(0);
  });

  it("exports the filler-word list", () => {
    expect(FILLER_WORDS.has("um")).toBe(true);
    expect(FILLER_WORDS.has("like")).toBe(true);
  });
});
