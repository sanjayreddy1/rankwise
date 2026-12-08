import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** POST /api/interview/env-check — real-time network health check for pre-interview checks. */
export async function POST(): Promise<Response> {
  return NextResponse.json({ ok: true });
}
