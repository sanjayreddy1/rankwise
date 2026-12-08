import { NextRequest } from "next/server";
import { z } from "zod";

import {
  parseJsonBody,
  respondWithError,
  respondWithJson,
} from "@/lib/api/respondWithError";
import { ValidationError } from "@/lib/errors";
import {
  postSignal,
  pollSignals,
  registerPeer,
  leaveRoom,
} from "@/lib/webrtc/signalStore";

export const dynamic = "force-dynamic";

const signalPostSchema = z.object({
  type: z.enum(["join", "offer", "answer", "candidate", "leave", "ping"]),
  senderId: z.string().min(1),
  senderName: z.string().min(1).default("Participant"),
  targetId: z.string().optional(),
  data: z.unknown().optional(),
});

/**
 * POST /api/meetings/[code]/signal — send WebRTC SDP offer, answer, or ICE candidate.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> },
): Promise<Response> {
  try {
    const { code } = await params;
    const body = await parseJsonBody<unknown>(req);
    const parsed = signalPostSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid signaling message format");
    }

    if (parsed.data.type === "join") {
      registerPeer(code, parsed.data.senderId, parsed.data.senderName);
    } else if (parsed.data.type === "leave") {
      leaveRoom(code, parsed.data.senderId);
      return respondWithJson({ ok: true });
    }

    const message = postSignal(code, {
      type: parsed.data.type,
      senderId: parsed.data.senderId,
      senderName: parsed.data.senderName,
      targetId: parsed.data.targetId,
      data: parsed.data.data,
    });

    return respondWithJson({ ok: true, messageId: message.id });
  } catch (err) {
    return respondWithError(err);
  }
}

/**
 * GET /api/meetings/[code]/signal?peerId=... — poll WebRTC signals for this peer.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> },
): Promise<Response> {
  try {
    const { code } = await params;
    const { searchParams } = new URL(req.url);
    const peerId = searchParams.get("peerId");

    if (!peerId) {
      throw new ValidationError("Missing peerId query parameter");
    }

    const result = pollSignals(code, peerId);
    return respondWithJson({
      ok: true,
      signals: result.signals,
      activePeers: result.activePeers,
    });
  } catch (err) {
    return respondWithError(err);
  }
}
