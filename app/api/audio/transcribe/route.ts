import { NextRequest } from "next/server";

import { requireSession } from "@/lib/auth";
import {
  requireSession as requireRow,
  asInputJson,
  createTranscript,
} from "@/lib/db/queries";
import { computeVoiceMetrics } from "@/lib/eval/voiceMetrics";
import { transcribeAudio } from "@/lib/groq/whisper";
import { respondWithError, respondWithJson } from "@/lib/api/respondWithError";
import { assertSameOrigin } from "@/lib/utils/csrf";
import { checkRateLimit } from "@/lib/utils/rateLimiter";
import {
  detectMimeFromSignature,
  verifyAudioSignature,
} from "@/lib/utils/fileSignature";
import {
  ValidationError,
  RateLimitError,
  UnauthorizedError,
} from "@/lib/errors";
import { transcriptionOutputSchema } from "@/schemas";
import { MAX_AUDIO_BYTES, MAX_AUDIO_DURATION_SEC } from "@/schemas/audio";

export const dynamic = "force-dynamic";

/** POST /api/audio/transcribe — security.md §4: WAV/MP3/WebM only, ≤10 MB, ≤3 min. */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    assertSameOrigin(req);
    const form = await req.formData();
    const sessionIdRaw = form.get("sessionId");
    if (typeof sessionIdRaw !== "string" || sessionIdRaw.length === 0) {
      throw new ValidationError("Missing sessionId");
    }
    const sessionId = sessionIdRaw;
    const appSession = await requireSession();
    const session = await requireRow(sessionId);
    if (session.userId !== appSession.user.id)
      throw new UnauthorizedError("Session not found");

    const rate = checkRateLimit(`transcribe:${sessionId}`, 20, 60_000);
    if (!rate.ok)
      return respondWithError(new RateLimitError(rate.retryAfterMs ?? 60_000));

    const audio = form.get("audio");
    if (!(audio instanceof File))
      throw new ValidationError("Missing 'audio' file field");
    if (audio.size === 0) throw new ValidationError("Empty audio file");
    if (audio.size > MAX_AUDIO_BYTES)
      throw new ValidationError(
        "Audio exceeds the 10 MB limit (security.md §4)",
      );

    const buf = Buffer.from(await audio.arrayBuffer());
    if (!verifyAudioSignature(buf)) {
      throw new ValidationError(
        "Unsupported or invalid audio file. Accepted: WAV, MP3, WebM (security.md §4)",
      );
    }
    const detectedMime = detectMimeFromSignature(buf);
    if (!detectedMime)
      throw new ValidationError("Unsupported audio format (security.md §4)");

    const transcription = await transcribeAudio(audio);
    if (transcription.durationSec > MAX_AUDIO_DURATION_SEC) {
      throw new ValidationError(
        "Audio exceeds the 3 minute limit (security.md §4)",
      );
    }

    const metrics = computeVoiceMetrics({
      durationSec: transcription.durationSec,
      text: transcription.text,
      words: transcription.words,
    });

    // security.md §4: raw audio is deleted after transcription (we only store the text + metrics).
    await createTranscript({
      sessionId,
      userId: appSession.user.id,
      text: transcription.text,
      metrics: asInputJson(metrics),
    });

    return respondWithJson(
      transcriptionOutputSchema.parse({ text: transcription.text, metrics }),
    );
  } catch (err) {
    return respondWithError(err);
  }
}
