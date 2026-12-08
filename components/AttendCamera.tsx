"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { FaceTrackerOverlay } from "@/components/FaceTrackerOverlay";

interface AttendCameraProps {
  onWarning: () => void;
  showHud?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Attend mode camera feed with real-time RankWise face & attentiveness tracking.
 * Features automated track cleanup on unmount, natural mirror rendering,
 * permission retry handling, and responsive aspect-ratio framing.
 */
export function AttendCamera({
  onWarning,
  showHud = true,
  className = "",
  style,
}: AttendCameraProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    setLoading(true);
    setError(null);

    // Stop any existing active tracks before starting a new one
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Webcam access is not supported by your browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          width: { ideal: 640 },
          height: { ideal: 360 },
          facingMode: "user",
        },
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setVideoEl(videoRef.current);
        await videoRef.current.play().catch(() => undefined);
      }
      setLoading(false);
    } catch (err: unknown) {
      setLoading(false);
      const name = (err as { name?: string })?.name;
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setError(
          "Camera access was denied. Please allow camera permissions in your browser address bar to enable face attentiveness proctoring.",
        );
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setError("No camera device was detected on your system.");
      } else {
        setError(
          "Could not initialize camera feed. Please check that no other application is using your webcam.",
        );
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!cancelled) {
      void startCamera();
    }

    // Cleanup: completely release hardware webcam when unmounted
    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [startCamera]);

  return (
    <div
      className={`camera-container ${className}`.trim()}
      style={{
        position: "relative",
        width: "100%",
        margin: 0,
        borderRadius: 12,
        overflow: "hidden",
        background: "#020817",
        border: "1.5px solid rgba(244, 63, 94, 0.65)",
        aspectRatio: "4 / 3",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 10px 28px rgba(0, 0, 0, 0.45)",
        ...style,
      }}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        className="camera-feed"
        muted
        playsInline
        autoPlay
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: "scaleX(-1)", // Mirror selfie camera naturally
          display: error ? "none" : "block",
        }}
      />

      {/* AI Face & Attentiveness HUD Overlay */}
      {videoEl && !error && !loading ? (
        <FaceTrackerOverlay
          video={videoEl}
          enabled
          onWarning={onWarning}
          showHud={showHud}
        />
      ) : null}

      {/* Loading Placeholder */}
      {loading && !error && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(6, 27, 61, 0.8)",
            gap: 10,
            zIndex: 2,
          }}
        >
          <div
            className="spinner"
            style={{ width: 28, height: 28, borderTopColor: "var(--volt)" }}
          />
          <span style={{ fontSize: 13, color: "var(--fg-muted)" }}>
            Starting RankWise Proctoring Camera...
          </span>
        </div>
      )}

      {/* Error / Permission Blocked Message */}
      {error && (
        <div
          style={{
            padding: 20,
            textAlign: "center",
            color: "var(--fg)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
            zIndex: 3,
          }}
          role="alert"
        >
          <span style={{ fontSize: 28 }}>📷</span>
          <p style={{ margin: 0, fontSize: 13, color: "var(--rose)", lineHeight: 1.4 }}>
            {error}
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={startCamera}
            style={{ fontSize: 12, padding: "4px 12px", minHeight: 32 }}
          >
            ↻ Retry Camera Access
          </button>
        </div>
      )}
    </div>
  );
}

export default AttendCamera;
