"use client";

// src/components/voice.ts
import { useCallback, useEffect, useRef, useState } from "react";
import { useIsClient } from "./client.js";
import { useLatest } from "./latest.js";
function recognitionCtor() {
  if (typeof window === "undefined") return null;
  const w = window;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
function pageLang() {
  if (typeof document === "undefined") return "";
  return document.documentElement.lang || (typeof navigator !== "undefined" ? navigator.language : "") || "";
}
var DICTATION_MAX_MS = 3e4;
function useDictation({ lang, onText }) {
  const isClient = useIsClient();
  const supported = isClient && recognitionCtor() !== null;
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(null);
  const [onDevice, setOnDevice] = useState(null);
  const rec = useRef(null);
  const timer = useRef(void 0);
  const onTextRef = useLatest(onText);
  const clear = () => {
    if (timer.current !== void 0) clearTimeout(timer.current);
    timer.current = void 0;
  };
  const stop = useCallback(() => {
    clear();
    const r = rec.current;
    if (!r) return;
    try {
      r.stop();
    } catch {
    }
  }, []);
  const start = useCallback(() => {
    if (rec.current) return;
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = lang || pageLang();
    r.interimResults = true;
    r.continuous = true;
    const local = "processLocally" in r;
    if (local) r.processLocally = true;
    setOnDevice(local);
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text = res[0].transcript;
        if (res.isFinal) onTextRef.current(text.trim(), true);
        else interim += text;
      }
      if (interim) onTextRef.current(interim.trim(), false);
    };
    r.onerror = (e) => setError(e.error ?? "error");
    r.onend = () => {
      clear();
      if (rec.current === r) rec.current = null;
      setListening(false);
    };
    rec.current = r;
    setError(null);
    try {
      r.start();
    } catch (err) {
      rec.current = null;
      setError(err instanceof Error && err.name ? err.name : "error");
      return;
    }
    setListening(true);
    clear();
    timer.current = setTimeout(stop, DICTATION_MAX_MS);
  }, [lang, onTextRef, stop]);
  useEffect(
    () => () => {
      clear();
      const r = rec.current;
      rec.current = null;
      if (r) {
        r.onend = null;
        r.onresult = null;
        try {
          r.abort();
        } catch {
        }
      }
    },
    []
  );
  return { supported, listening, onDevice, start, stop, error };
}
function pickSpeechVoice(voices, lang) {
  const want = lang.toLowerCase();
  const base = want.split("-")[0] ?? "";
  const matches = (v, exact) => {
    const l = v.lang.toLowerCase().replace("_", "-");
    return exact ? l === want : l.split("-")[0] === base;
  };
  for (const exact of [true, false]) {
    const local = voices.find((v) => v.localService && matches(v, exact));
    if (local) return local;
  }
  for (const exact of [true, false]) {
    const any = voices.find((v) => matches(v, exact));
    if (any) return any;
  }
  return null;
}
function useSpeech() {
  const isClient = useIsClient();
  const supported = isClient && typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  const [speaking, setSpeaking] = useState(false);
  const current = useRef(null);
  const stop = useCallback(() => {
    if (!current.current) return;
    current.current = null;
    setSpeaking(false);
    try {
      window.speechSynthesis.cancel();
    } catch {
    }
  }, []);
  const speak = useCallback((text) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const lang = pageLang();
    if (lang) u.lang = lang;
    const voice = pickSpeechVoice(synth.getVoices?.() ?? [], lang || "en");
    if (voice) u.voice = voice;
    const done = () => {
      if (current.current !== u) return;
      current.current = null;
      setSpeaking(false);
    };
    u.onend = done;
    u.onerror = done;
    current.current = u;
    setSpeaking(true);
    synth.speak(u);
  }, []);
  useEffect(
    () => () => {
      if (current.current) {
        current.current = null;
        try {
          window.speechSynthesis.cancel();
        } catch {
        }
      }
    },
    []
  );
  return { supported, speaking, speak, stop };
}
export {
  DICTATION_MAX_MS,
  pickSpeechVoice,
  useDictation,
  useSpeech
};
