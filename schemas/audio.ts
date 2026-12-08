import { z } from "zod";

export const audioUploadSchema = z.object({
  sessionId: z.string().min(1).max(255),
  audio: z.instanceof(File),
});

export const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // security.md §4: 10 MB
export const MAX_AUDIO_DURATION_SEC = 180; // security.md §4: 3 minutes
