/**
 * Audio upload safety (security.md §4): verify MIME type and file signature.
 * Accept only WAV, MP3 and WebM; WAV/MP3 handled here, WebM detected by its
 * EBML header (0x1A45DFA3).
 */
export type AudioMimeType = "audio/wav" | "audio/mpeg" | "audio/webm";

export function detectMimeFromSignature(buf: Buffer): AudioMimeType | null {
  if (buf.length < 12) return null;

  const riff = buf.subarray(0, 4).toString("latin1");
  const wave = buf.subarray(8, 12).toString("latin1");
  if (riff === "RIFF" && wave === "WAVE") return "audio/wav";

  if (
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  ) {
    return "audio/webm";
  }

  // ID3 tag, or frame sync 0xFFEx/0xFFFx (MP3).
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33)
    return "audio/mpeg";
  if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return "audio/mpeg";

  return null;
}

export function verifyAudioSignature(buf: Buffer): boolean {
  return detectMimeFromSignature(buf) !== null;
}
