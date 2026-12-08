"use client";

import { useEffect, useRef } from "react";

interface Face {
  boundingBox?: { x: number; y: number; width: number; height: number };
}
interface FaceDetectorLike {
  detect: (image: HTMLVideoElement) => Promise<Face[]>;
}

export interface FaceMonitorProps {
  video: HTMLVideoElement | null;
  enabled: boolean;
  onWarning: () => void;
}

/**
 * Camera-based face monitor (rules.md: face detection for interview warnings).
 * Uses the browser FaceDetector API (YOLO-style face detection); warns when the
 * face is not detected or not centered (user turning away / facing other side).
 * Falls back to disabled if FaceDetector is unavailable.
 */
export function FaceMonitor({ video, enabled, onWarning }: FaceMonitorProps) {
  const awayRef = useRef(false);

  useEffect(() => {
    if (!video || !enabled || !("FaceDetector" in window)) return;
    let cancelled = false;
    let detector: FaceDetectorLike | null = null;
    (async () => {
      try {
        const Ctor = (
          window as unknown as { FaceDetector: new () => FaceDetectorLike }
        ).FaceDetector;
        detector = new Ctor();
      } catch {
        // FaceDetector unavailable — face monitoring disabled (see README).
        return;
      }
      const timer = setInterval(() => {
        void (async () => {
          if (cancelled || !detector) return;
          try {
            const faces = await detector.detect(video);
            const face = faces[0];
            const present = faces.length > 0 && Boolean(face?.boundingBox);
            const centered = present
              ? Math.abs(
                  video.clientWidth / 2 -
                    (face!.boundingBox!.x + face!.boundingBox!.width / 2),
                ) <
                  video.clientWidth * 0.25 &&
                Math.abs(
                  video.clientHeight / 2 -
                    (face!.boundingBox!.y + face!.boundingBox!.height / 2),
                ) <
                  video.clientHeight * 0.25
              : false;
            const away = !present || !centered;
            if (away) {
              if (!awayRef.current) {
                awayRef.current = true;
                onWarning();
              }
            } else {
              awayRef.current = false;
            }
          } catch {
            // Detection errors ignored while the camera warms up.
          }
        })();
      }, 800);
      return () => {
        cancelled = true;
        clearInterval(timer);
      };
    })();
    return () => {
      cancelled = true;
    };
  }, [video, enabled, onWarning]);

  return null;
}
