"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface EnvCheck {
  ok: boolean;
  label: string;
}

export interface EnvChecksResult {
  network: EnvCheck;
  camera: EnvCheck;
  microphone: EnvCheck;
  allReady: boolean;
}

/** Pre-interview environment checks — real-time: network, camera, microphone. */
export function EnvironmentChecks({ onReady }: { onReady: (r: EnvChecksResult) => void }) {
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const [network, setNetwork] = useState<EnvCheck>({ ok: false, label: "Pending…" });
  const [camera, setCamera] = useState<EnvCheck>({ ok: false, label: "Pending…" });
  const [microphone, setMicrophone] = useState<EnvCheck>({ ok: false, label: "Pending…" });

  const allReady = network.ok && camera.ok && microphone.ok;

  const runChecks = useCallback(async () => {
    try {
      const netOk = navigator.onLine && (await fetch("/api/interview/env-check").then((r) => r.ok));
      setNetwork({ ok: netOk, label: netOk ? "Online" : "Offline" });
    } catch {
      setNetwork({ ok: false, label: "Offline" });
    }
    try {
      cameraStreamRef.current = await navigator.mediaDevices.getUserMedia({ video: true });
      setCamera({ ok: true, label: "Camera ready" });
    } catch (e) {
      const name = (e as Error)?.name ?? "";
      if (name === "NotFoundError") setCamera({ ok: false, label: "No camera device found" });
      else if (name === "NotAllowedError") setCamera({ ok: false, label: "Camera permission denied" });
      else setCamera({ ok: false, label: name || "Camera unavailable" });
    }
    try {
      micStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicrophone({ ok: true, label: "Microphone ready" });
    } catch (e) {
      const name = (e as Error)?.name ?? "";
      if (name === "NotFoundError") setMicrophone({ ok: false, label: "No microphone device found" });
      else if (name === "NotAllowedError") setMicrophone({ ok: false, label: "Microphone permission denied" });
      else setMicrophone({ ok: false, label: name || "Microphone unavailable" });
    }
  }, []);

  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    let stop = false;
    const poll = () => {
      if (stop) return;
      if (network.ok && camera.ok && microphone.ok) {
        readyRef.current({ network, camera, microphone, allReady: true });
        return;
      }
      window.setTimeout(poll, 250);
    };
    poll();
    return () => {
      stop = true;
      if (cameraStreamRef.current) cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      if (micStreamRef.current) micStreamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, [network, camera, microphone]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {[network, camera, microphone].map((c, i) => (
        <div key={`env-check-${i}`} style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={c.ok ? { color: "var(--volt)" } : { color: "var(--navy)" }}>{c.ok ? "✓" : "○"}</span>
          <span className="muted">{c.label}</span>
        </div>
      ))}
      <button type="button" className="btn btn-primary" style={{ alignSelf: "flex-start", marginTop: 8 }} onClick={runChecks} disabled={allReady}>
        {allReady ? "Environment ready" : "Check network, camera and mic"}
      </button>
    </div>
  );
}
