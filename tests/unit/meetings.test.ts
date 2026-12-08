import { describe, expect, it } from "vitest";
import { meetingInviteEmailTemplate } from "@/lib/mail/templates";
import {
  postSignal,
  pollSignals,
  registerPeer,
  leaveRoom,
} from "@/lib/webrtc/signalStore";

describe("WebRTC Meetings & Signaling", () => {
  it("formats meeting invite emails with direct link and access code", () => {
    const { subject, html } = meetingInviteEmailTemplate({
      meetingTitle: "Fullstack Architecture Evaluation",
      hostName: "Engineering Lead",
      meetingCode: "RW-9281-K",
      joinUrl: "https://rankwise.ai/meeting/RW-9281-K",
      recipientEmail: "candidate@example.com",
    });

    expect(subject).toContain("Fullstack Architecture Evaluation");
    expect(subject).toContain("RW-9281-K");
    expect(html).toContain("Engineering Lead");
    expect(html).toContain("RW-9281-K");
    expect(html).toContain("https://rankwise.ai/meeting/RW-9281-K");
  });

  it("registers peers and exchanges WebRTC signals between participants", () => {
    const roomCode = `TEST_${Date.now()}`;
    const peerA = "peer_alice";
    const peerB = "peer_bob";

    // 1. Register peers
    registerPeer(roomCode, peerA, "Alice");
    registerPeer(roomCode, peerB, "Bob");

    // 2. Peer A posts an offer to Peer B
    postSignal(roomCode, {
      type: "offer",
      senderId: peerA,
      senderName: "Alice",
      targetId: peerB,
      data: { sdp: "v=0...fake-sdp-offer" },
    });

    // 3. Peer B polls and receives the offer
    const pollB = pollSignals(roomCode, peerB);
    expect(pollB.signals).toHaveLength(1);
    expect(pollB.signals[0]?.type).toBe("offer");
    expect(pollB.signals[0]?.senderId).toBe(peerA);

    // 4. Repeated poll for Peer B has no duplicate signals
    const pollB2 = pollSignals(roomCode, peerB);
    expect(pollB2.signals).toHaveLength(0);

    // 5. Peer B responds with an answer
    postSignal(roomCode, {
      type: "answer",
      senderId: peerB,
      senderName: "Bob",
      targetId: peerA,
      data: { sdp: "v=0...fake-sdp-answer" },
    });

    // 6. Peer A polls and receives the answer
    const pollA = pollSignals(roomCode, peerA);
    expect(pollA.signals).toHaveLength(1);
    expect(pollA.signals[0]?.type).toBe("answer");
    expect(pollA.signals[0]?.senderId).toBe(peerB);

    // 7. Peer leaves
    leaveRoom(roomCode, peerB);
    const afterLeave = pollSignals(roomCode, peerA);
    expect(afterLeave.signals.some((s) => s.type === "leave")).toBe(true);
  });
});
