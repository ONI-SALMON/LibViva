"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

interface RecResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecEvent {
  resultIndex: number;
  results: ArrayLike<RecResult>;
}
interface Recognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type RecCtor = new () => Recognizer;

const ERR: Record<string, string> = {
  "not-allowed": "El navegador no tiene permiso para usar el micrófono.",
  "service-not-allowed": "El navegador no tiene permiso para usar el micrófono.",
  "no-speech": "No escuché nada. Intenta de nuevo, más cerca del micrófono.",
  "audio-capture": "No encontré un micrófono.",
  network: "Sin conexión para el dictado.",
};

/** Browser speech-to-text (Web Speech API, es-MX). `soportado` is false in e.g. Firefox: callers keep the textarea. */
export function useDictado(onTexto: (texto: string) => void) {
  const recRef = useRef<Recognizer | null>(null);
  const baseRef = useRef("");
  const [escuchando, setEscuchando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const soportado = useSyncExternalStore(
    () => () => undefined,
    () => {
      const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
      return Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition);
    },
    () => false,
  );

  useEffect(() => () => recRef.current?.stop(), []);

  const iniciar = useCallback(
    (textoActual: string) => {
      const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
      const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
      if (!Ctor) return;
      setError(null);
      baseRef.current = textoActual.trim() ? textoActual.trim() + " " : "";
      const rec = new Ctor();
      rec.lang = "es-MX";
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (e) => {
        let dicho = "";
        for (let i = 0; i < e.results.length; i++) dicho += e.results[i][0].transcript;
        onTexto(baseRef.current + dicho.trim());
      };
      rec.onerror = (e) => setError(ERR[e.error] ?? "No se pudo usar el dictado.");
      rec.onend = () => setEscuchando(false);
      recRef.current = rec;
      try {
        rec.start();
        setEscuchando(true);
      } catch {
        setEscuchando(false);
      }
    },
    [onTexto],
  );

  const detener = useCallback(() => recRef.current?.stop(), []);
  return { soportado, escuchando, error, iniciar, detener };
}
