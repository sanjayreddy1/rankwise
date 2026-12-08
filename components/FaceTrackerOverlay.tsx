"use client";

import { useEffect, useRef, useState } from "react";
import {
  RankWiseFaceTracker,
  type FaceTrackingMetrics,
} from "@/lib/face/faceTracker";

interface FaceTrackerOverlayProps {
  video: HTMLVideoElement | null;
  enabled?: boolean;
  onWarning?: () => void;
  showHud?: boolean;
}

export function FaceTrackerOverlay({
  video,
  enabled = true,
  onWarning,
  showHud = true,
}: FaceTrackerOverlayProps) {
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [metrics, setMetrics] = useState<FaceTrackingMetrics | null>(null);
  const warningTriggeredRef = useRef(false);

  useEffect(() => {
    if (!video || !enabled) return;

    const tracker = new RankWiseFaceTracker(video, (m) => {
      setMetrics(m);

      // Warning condition: looking away for > 3 seconds
      if (tracker.getLookingAwaySeconds() > 3.0) {
        if (!warningTriggeredRef.current) {
          warningTriggeredRef.current = true;
          onWarning?.();
        }
      } else {
        warningTriggeredRef.current = false;
      }

      // Draw HUD on canvas overlay
      const canvas = overlayCanvasRef.current;
      if (!canvas || !showHud) return;

      const rect = video.getBoundingClientRect();
      if (canvas.width !== rect.width || canvas.height !== rect.height) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (m.detected && m.box) {
        const scaleX = canvas.width / (video.videoWidth || canvas.width);
        const scaleY = canvas.height / (video.videoHeight || canvas.height);

        const bx = m.box.x * scaleX;
        const by = m.box.y * scaleY;
        const bw = m.box.width * scaleX;
        const bh = m.box.height * scaleY;

        const isGood = !m.isLookingAway;
        const color = isGood ? "#A3E635" : "#F43F5E";

        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;

        // Draw futuristic corner brackets around face
        const cornerLen = Math.min(22, bw * 0.25);
        // Top Left
        ctx.beginPath();
        ctx.moveTo(bx, by + cornerLen);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + cornerLen, by);
        ctx.stroke();

        // Top Right
        ctx.beginPath();
        ctx.moveTo(bx + bw - cornerLen, by);
        ctx.lineTo(bx + bw, by);
        ctx.lineTo(bx + bw, by + cornerLen);
        ctx.stroke();

        // Bottom Left
        ctx.beginPath();
        ctx.moveTo(bx, by + bh - cornerLen);
        ctx.lineTo(bx, by + bh);
        ctx.lineTo(bx + cornerLen, by + bh);
        ctx.stroke();

        // Bottom Right
        ctx.beginPath();
        ctx.moveTo(bx + bw - cornerLen, by + bh);
        ctx.lineTo(bx + bw, by + bh);
        ctx.lineTo(bx + bw, by + bh - cornerLen);
        ctx.stroke();

        // Eye crosshairs
        if (m.landmarks) {
          const lx = m.landmarks.leftEye.x * scaleX;
          const ly = m.landmarks.leftEye.y * scaleY;
          const rx = m.landmarks.rightEye.x * scaleX;
          const ry = m.landmarks.rightEye.y * scaleY;

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(lx, ly, 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(rx, ry, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    tracker.start();

    return () => {
      tracker.stop();
    };
  }, [video, enabled, onWarning, showHud]);

  if (!enabled) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: "none",
        overflow: "hidden",
        borderRadius: "inherit",
      }}
    >
      <canvas
        ref={overlayCanvasRef}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          zIndex: 1,
        }}
      />

      {/* Attentiveness HUD Bottom Status Bar */}
      {showHud && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
            background: "rgba(9, 13, 22, 0.86)",
            backdropFilter: "blur(6px)",
            padding: "5px 10px",
            borderTop: "1px solid rgba(255, 255, 255, 0.08)",
            fontSize: 10.5,
            fontWeight: 700,
          }}
        >
          <span
            style={{
              color: !metrics
                ? "var(--fg-muted)"
                : !metrics.detected || metrics.isLookingAway
                  ? "#f87171"
                  : "#4ade80",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {!metrics
              ? "Initializing..."
              : !metrics.detected
                ? "! No face detected"
                : metrics.isLookingAway
                  ? "! Looking away"
                  : `● Focused (${metrics.attentivenessScore}%)`}
          </span>
          <span
            style={{
              fontSize: 9.5,
              fontWeight: 800,
              letterSpacing: "0.06em",
              color: "rgba(255, 255, 255, 0.72)",
              flexShrink: 0,
            }}
          >
            AI PROCTOR
          </span>
        </div>
      )}
    </div>
  );
}
