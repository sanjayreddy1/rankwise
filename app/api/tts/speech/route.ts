import { NextRequest } from "next/server";

import { speechWav } from "@/lib/gemini/tts";

export const dynamic = "force-dynamic";

/** GET /api/tts/speech?text=... — practice-mode interviewer voice (Gemini TTS). */
export async function GET(req: NextRequest): Promise<Response> {
  const text = req.nextUrl.searchParams.get("text");
  if (!text || text.trim().length === 0) {
    return new Response("Missing text", { status: 400 });
  }
  const wav = await speechWav(text);
  if (!wav) {
    return new Response("TTS unavailable", { status: 503 });
  }
  return new Response(new Uint8Array(wav), {
    headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store" },
  });
}
