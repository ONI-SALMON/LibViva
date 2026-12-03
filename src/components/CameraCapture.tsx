"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export interface Captura {
  /** JPEG base64 without the data: prefix, long side ≤ 1600 px */
  base64: string;
  /** data: URL for preview */
  dataUrl: string;
}


/**
 * Full-screen live viewfinder using the device camera (getUserMedia).
 * Falls back to the native camera/gallery picker when the live camera is unavailable or denied.
 * Photos stay in the browser until the caller sends them.
 */
export function CameraCapture({ onCapture, onCancel }: { onCapture: (c: Captura) => void; onCancel: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [torch, setTorch] = useState<{ available: boolean; on: boolean }>({ available: false, on: false });

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Este navegador no permite abrir la cámara aquí.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const track = stream.getVideoTracks()[0];
        const caps = (track?.getCapabilities?.() ?? {}) as { torch?: boolean };
        setTorch({ available: Boolean(caps.torch), on: false });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setReady(true);
      } catch (e) {
        const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
        setError(denied ? "No diste permiso a la cámara. Puedes activarlo en el navegador o usar la cámara del celular." : "No pude abrir la cámara.");
      }
    })();
    return () => {
      cancelled = true;
      stop();
    };
  }, [stop]);

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torch.on;
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] });
      setTorch((t) => ({ ...t, on: next }));
    } catch {
      setTorch({ available: false, on: false });
    }
  }

  function disparar() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const scale = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(v.videoWidth * scale);
    canvas.height = Math.round(v.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    stop();
    onCapture({ base64: dataUrl.split(",")[1], dataUrl });
  }

  async function desdeArchivo(file: File | undefined) {
    if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      stop();
      onCapture({ base64: dataUrl.split(",")[1], dataUrl });
    } catch {
      setError("No pude leer esa imagen. Prueba con otra.");
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Cámara" className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="relative min-h-0 flex-1">
        <video ref={videoRef} playsInline muted autoPlay className="h-full w-full object-cover" />
        {ready && (
          <div aria-hidden className="pointer-events-none absolute inset-6 border-2 border-white/70">
            <span className="absolute -top-px -left-px size-6 border-l-4 border-t-4 border-[#7df9ff]" />
            <span className="absolute -top-px -right-px size-6 border-r-4 border-t-4 border-[#7df9ff]" />
            <span className="absolute -bottom-px -left-px size-6 border-b-4 border-l-4 border-[#7df9ff]" />
            <span className="absolute -bottom-px -right-px size-6 border-b-4 border-r-4 border-[#7df9ff]" />
          </div>
        )}
        {ready && <p className="absolute inset-x-0 top-2 text-center text-sm drop-shadow">Encuadra la página completa, derecha y con luz.</p>}
        {error && (
          <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/85 p-6 text-center">
            <p className="max-w-sm text-lg">{error}</p>
            <label className="flex min-h-12 cursor-pointer items-center bg-white px-6 font-semibold text-black">
              Abrir cámara del celular o galería
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => desdeArchivo(e.target.files?.[0])} />
            </label>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 bg-black px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button onClick={() => { stop(); onCancel(); }} className="min-h-12 min-w-24 text-left text-lg">Cancelar</button>
        <button
          onClick={disparar}
          disabled={!ready}
          aria-label="Tomar foto"
          className="size-[72px] rounded-full border-4 border-white bg-white/20 disabled:opacity-30"
        >
          <span className="mx-auto block size-14 rounded-full bg-white" />
        </button>
        <div className="flex min-w-24 justify-end">
          {torch.available ? (
            <button onClick={toggleTorch} aria-pressed={torch.on} className="min-h-12 text-lg">
              Linterna {torch.on ? "on" : "off"}
            </button>
          ) : (
            <label className="min-h-12 cursor-pointer py-3 text-lg">
              Galería
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => desdeArchivo(e.target.files?.[0])} />
            </label>
          )}
        </div>
      </div>
    </div>
  );
}
