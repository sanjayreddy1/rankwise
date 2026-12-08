"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { FaceTrackerOverlay } from "@/components/FaceTrackerOverlay";

interface WebRtcMeetingRoomProps {
  meetingCode: string;
  meetingTitle: string;
  currentUser?: {
    name?: string | null;
    email?: string | null;
    role?: string | null;
  } | null;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export function WebRtcMeetingRoom({
  meetingCode,
  meetingTitle,
  currentUser,
}: WebRtcMeetingRoomProps) {
  // Participant Identity
  const [peerId] = useState(() => `peer_${Math.random().toString(36).slice(2, 9)}`);
  const [userName, setUserName] = useState(
    currentUser?.name || `Participant-${Math.floor(Math.random() * 900 + 100)}`,
  );
  const [isJoined, setIsJoined] = useState(false);

  // Media Streams
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  // Call Controls
  const [micEnabled, setMicEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [showFaceHud, setShowFaceHud] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  // Attentiveness Tracking
  const [warnings, setWarnings] = useState(0);

  // WebRTC Connection State
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const remotePeerIdRef = useRef<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<
    "waiting" | "connecting" | "connected" | "disconnected"
  >("waiting");
  const [participants, setParticipants] = useState<Array<{ id: string; name: string }>>([]);

  // Initialize Local Camera & Microphone
  const initLocalMedia = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      setLocalStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      return stream;
    } catch {
      // Audio-only or permission fallback
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        setLocalStream(audioStream);
        setVideoEnabled(false);
        return audioStream;
      } catch {
        console.warn("No camera or mic permissions granted");
        return null;
      }
    }
  }, []);

  // Post WebRTC signal helper
  const sendSignal = useCallback(
    async (
      type: "join" | "offer" | "answer" | "candidate" | "leave" | "ping",
      targetId?: string,
      data?: unknown,
    ) => {
      try {
        await fetch(`/api/meetings/${meetingCode}/signal`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type,
            senderId: peerId,
            senderName: userName,
            targetId,
            data,
          }),
        });
      } catch {
        // Signaling network error handled gracefully
      }
    },
    [meetingCode, peerId, userName],
  );

  // Setup Peer Connection
  const createPeerConnection = useCallback(
    (targetPeerId: string, stream: MediaStream) => {
      if (pcRef.current) {
        pcRef.current.close();
      }

      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;
      remotePeerIdRef.current = targetPeerId;

      // Add local media tracks to peer connection
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      // Handle incoming remote media tracks
      pc.ontrack = (event) => {
        const [incomingStream] = event.streams;
        if (incomingStream) {
          setRemoteStream(incomingStream);
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = incomingStream;
          }
        }
      };

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal("candidate", targetPeerId, event.candidate.toJSON());
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setConnectionStatus("connected");
        } else if (
          pc.connectionState === "disconnected" ||
          pc.connectionState === "failed"
        ) {
          setConnectionStatus("disconnected");
        }
      };

      return pc;
    },
    [sendSignal],
  );

  // Start call as caller
  const initiateCall = useCallback(
    async (targetPeerId: string, stream: MediaStream) => {
      setConnectionStatus("connecting");
      const pc = createPeerConnection(targetPeerId, stream);
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await sendSignal("offer", targetPeerId, {
          type: offer.type,
          sdp: offer.sdp,
        });
      } catch (err) {
        console.error("Failed to create WebRTC offer:", err);
      }
    },
    [createPeerConnection, sendSignal],
  );

  // Join the meeting
  async function handleJoinRoom() {
    const stream = await initLocalMedia();
    setIsJoined(true);
    await sendSignal("join");

    if (stream) {
      // Announce ready
      await sendSignal("ping");
    }
  }

  // Signaling Polling Loop
  useEffect(() => {
    if (!isJoined || !localStream) return;

    let cancelled = false;

    const interval = setInterval(async () => {
      if (cancelled) return;

      try {
        const res = await fetch(
          `/api/meetings/${meetingCode}/signal?peerId=${encodeURIComponent(peerId)}`,
        );
        if (!res.ok) return;

        const data = (await res.json()) as {
          signals: Array<{
            id: string;
            type: string;
            senderId: string;
            senderName: string;
            data?: any;
          }>;
          activePeers: Array<{ id: string; name: string }>;
        };

        if (data.activePeers) {
          setParticipants(data.activePeers);

          // If another peer has joined and we are not connected, initiate WebRTC handshake
          const otherPeer = data.activePeers.find((p) => p.id !== peerId);
          if (
            otherPeer &&
            !pcRef.current &&
            peerId > otherPeer.id // Deterministic caller election
          ) {
            void initiateCall(otherPeer.id, localStream);
          }
        }

        // Process incoming signaling messages
        for (const sig of data.signals || []) {
          if (sig.senderId === peerId) continue;

          // Received Offer
          if (sig.type === "offer" && sig.data?.sdp) {
            setConnectionStatus("connecting");
            const pc = createPeerConnection(sig.senderId, localStream);
            await pc.setRemoteDescription(new RTCSessionDescription(sig.data));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await sendSignal("answer", sig.senderId, {
              type: answer.type,
              sdp: answer.sdp,
            });
          }

          // Received Answer
          if (sig.type === "answer" && sig.data?.sdp && pcRef.current) {
            await pcRef.current.setRemoteDescription(
              new RTCSessionDescription(sig.data),
            );
          }

          // Received ICE Candidate
          if (sig.type === "candidate" && sig.data && pcRef.current) {
            try {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(sig.data));
            } catch {
              // Candidate error handled
            }
          }

          // Peer Left
          if (sig.type === "leave" && sig.senderId === remotePeerIdRef.current) {
            setRemoteStream(null);
            setConnectionStatus("waiting");
            if (pcRef.current) {
              pcRef.current.close();
              pcRef.current = null;
            }
          }
        }
      } catch {
        // Polling network drop handled
      }
    }, 1200);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [
    isJoined,
    localStream,
    meetingCode,
    peerId,
    createPeerConnection,
    initiateCall,
    sendSignal,
  ]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      if (localStream) {
        localStream.getTracks().forEach((t) => t.stop());
      }
      sendSignal("leave");
    };
  }, [localStream, sendSignal]);

  // Toggle Microphone
  function toggleMic() {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setMicEnabled(audioTrack.enabled);
      }
    }
  }

  // Toggle Video Camera
  function toggleVideo() {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setVideoEnabled(videoTrack.enabled);
      }
    }
  }

  // Screen Share Toggle
  async function toggleScreenShare() {
    if (!screenSharing) {
      try {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
        });
        const screenTrack = displayStream.getVideoTracks()[0];

        if (pcRef.current && screenTrack) {
          const sender = pcRef.current
            .getSenders()
            .find((s) => s.track?.kind === "video");
          if (sender) {
            sender.replaceTrack(screenTrack);
          }
        }

        if (localVideoRef.current && screenTrack) {
          localVideoRef.current.srcObject = displayStream;
        }

        screenTrack.onended = () => {
          stopScreenShare();
        };

        setScreenSharing(true);
      } catch {
        // User cancelled display media picker
      }
    } else {
      stopScreenShare();
    }
  }

  function stopScreenShare() {
    if (localStream && pcRef.current) {
      const originalVideo = localStream.getVideoTracks()[0];
      const sender = pcRef.current
        .getSenders()
        .find((s) => s.track?.kind === "video");
      if (sender && originalVideo) {
        sender.replaceTrack(originalVideo);
      }
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStream;
      }
    }
    setScreenSharing(false);
  }

  function handleCopyLink() {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 68px)",
        background: "var(--bg)",
        color: "var(--fg)",
        overflow: "hidden",
      }}
    >
      {/* Top Meeting Header Bar */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 24px",
          background: "var(--surface)",
          borderBottom: "1px solid var(--border-color)",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "var(--navy)",
              border: "1px solid var(--volt)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 15,
            }}
          >
            📹
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>{meetingTitle}</div>
            <div className="text-12 muted">
              Code: <strong style={{ color: "var(--volt)" }}>{meetingCode}</strong> ·{" "}
              {participants.length} Active in Room
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleCopyLink}
            style={{ fontSize: 13, padding: "6px 14px", minHeight: 34 }}
          >
            {copiedLink ? "✓ Link Copied!" : "📋 Copy Invite Link"}
          </button>
          <button
            type="button"
            className={`btn ${showFaceHud ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setShowFaceHud((prev) => !prev)}
            style={{ fontSize: 13, padding: "6px 14px", minHeight: 34 }}
          >
            🤖 AI Face HUD: {showFaceHud ? "ON" : "OFF"}
          </button>
        </div>
      </header>

      {/* Main Video Arena */}
      {!isJoined ? (
        /* Pre-join Lobby */
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <div
            className="card card--elevated"
            style={{ maxWidth: 480, width: "100%", padding: 36, textAlign: "center" }}
          >
            <div style={{ fontSize: 42, marginBottom: 16 }}>📹</div>
            <h2 style={{ margin: "0 0 8px" }}>Ready to join the meeting?</h2>
            <p className="muted" style={{ margin: "0 0 24px", fontSize: 14 }}>
              You are entering <strong>{meetingTitle}</strong> on RankWise.
            </p>

            <div style={{ marginBottom: 20, textAlign: "left" }}>
              <label className="uppercase-label" style={{ marginBottom: 6 }}>
                Your Display Name
              </label>
              <input
                type="text"
                className="input"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Alex Rivera"
                required
              />
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleJoinRoom}
              style={{ width: "100%", minHeight: 46, fontSize: 16 }}
            >
              Enter Video Room ➔
            </button>
          </div>
        </div>
      ) : (
        /* Active Conference Arena */
        <div
          style={{
            flex: 1,
            display: "grid",
            gridTemplateColumns: remoteStream ? "1fr 1fr" : "1fr",
            gap: 16,
            padding: 16,
            position: "relative",
            minHeight: 0,
          }}
        >
          {/* Remote Peer Video / Waiting Canvas */}
          {remoteStream ? (
            <div
              style={{
                position: "relative",
                background: "#020817",
                borderRadius: "var(--radius-sm)",
                overflow: "hidden",
                border: "1px solid var(--border-color)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <video
                ref={(el) => {
                  remoteVideoRef.current = el;
                  if (el && remoteStream) el.srcObject = remoteStream;
                }}
                autoPlay
                playsInline
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: 14,
                  left: 14,
                  background: "rgba(0, 0, 0, 0.7)",
                  backdropFilter: "blur(6px)",
                  padding: "4px 12px",
                  borderRadius: "var(--radius-full)",
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                👤 Remote Participant
              </div>
            </div>
          ) : (
            <div
              style={{
                background: "var(--surface)",
                borderRadius: "var(--radius-sm)",
                border: "1px dashed var(--border-color)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                padding: 32,
              }}
            >
              <div
                className="spinner"
                style={{ width: 32, height: 32, marginBottom: 16, borderTopColor: "var(--volt)" }}
              />
              <h3 style={{ margin: "0 0 6px" }}>Waiting for candidates to join...</h3>
              <p className="muted" style={{ maxWidth: 420, margin: "0 0 16px", fontSize: 13 }}>
                Share the code <strong style={{ color: "var(--volt)" }}>{meetingCode}</strong> or send
                invitees the direct link to initiate peer-to-peer WebRTC video.
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCopyLink}
                style={{ fontSize: 13 }}
              >
                {copiedLink ? "✓ Copied to Clipboard!" : "📋 Copy Meeting URL"}
              </button>
            </div>
          )}

          {/* Local Participant Video with RankWise Face Tracker */}
          <div
            style={{
              position: "relative",
              background: "#020817",
              borderRadius: "var(--radius-sm)",
              overflow: "hidden",
              border: "1px solid var(--border-color)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transform: "scaleX(-1)", // Mirror video for natural feel
              }}
            />

            {/* RankWise AI Face & Attentiveness HUD */}
            <FaceTrackerOverlay
              video={localVideoRef.current}
              enabled={showFaceHud && videoEnabled}
              onWarning={() => setWarnings((w) => w + 1)}
              showHud={showFaceHud}
            />

            <div
              style={{
                position: "absolute",
                bottom: 14,
                left: 14,
                zIndex: 5,
                background: "rgba(0, 0, 0, 0.7)",
                backdropFilter: "blur(6px)",
                padding: "4px 12px",
                borderRadius: "var(--radius-full)",
                fontSize: 12,
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span>👤 {userName} (You)</span>
              {!micEnabled && <span style={{ color: "var(--rose)" }}>· 🔇 Muted</span>}
            </div>

            {warnings > 0 && (
              <div
                style={{
                  position: "absolute",
                  top: 14,
                  right: 14,
                  zIndex: 5,
                  background: "rgba(244, 63, 94, 0.2)",
                  border: "1px solid var(--rose)",
                  padding: "4px 10px",
                  borderRadius: "var(--radius-sm)",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--rose)",
                }}
              >
                ⚠️ Attentiveness Alerts: {warnings}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Meeting Controls Dock */}
      {isJoined && (
        <footer
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            padding: "16px 24px",
            background: "var(--surface)",
            borderTop: "1px solid var(--border-color)",
            flexShrink: 0,
          }}
        >
          {/* Microphone */}
          <button
            type="button"
            onClick={toggleMic}
            className={`btn ${micEnabled ? "btn-secondary" : "btn-ghost"}`}
            style={{
              padding: "10px 18px",
              minHeight: 44,
              fontSize: 14,
              borderColor: !micEnabled ? "var(--rose)" : undefined,
              color: !micEnabled ? "var(--rose)" : undefined,
            }}
          >
            {micEnabled ? "🎙️ Mute Mic" : "🔇 Unmute Mic"}
          </button>

          {/* Camera */}
          <button
            type="button"
            onClick={toggleVideo}
            className={`btn ${videoEnabled ? "btn-secondary" : "btn-ghost"}`}
            style={{
              padding: "10px 18px",
              minHeight: 44,
              fontSize: 14,
              borderColor: !videoEnabled ? "var(--rose)" : undefined,
              color: !videoEnabled ? "var(--rose)" : undefined,
            }}
          >
            {videoEnabled ? "📹 Stop Video" : "📷 Start Video"}
          </button>

          {/* Screen Share */}
          <button
            type="button"
            onClick={toggleScreenShare}
            className={`btn ${screenSharing ? "btn-primary" : "btn-secondary"}`}
            style={{ padding: "10px 18px", minHeight: 44, fontSize: 14 }}
          >
            {screenSharing ? "🛑 Stop Sharing" : "🖥️ Share Screen"}
          </button>

          {/* Leave Call */}
          <Link
            href="/meeting"
            className="btn"
            style={{
              background: "rgba(244, 63, 94, 0.15)",
              color: "var(--rose)",
              border: "1px solid rgba(244, 63, 94, 0.4)",
              padding: "10px 20px",
              minHeight: 44,
              fontSize: 14,
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            🔴 Leave Meeting
          </Link>
        </footer>
      )}
    </div>
  );
}
