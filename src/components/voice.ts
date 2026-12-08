'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useIsClient } from './client';
import { useLatest } from './latest';

// The browser's own speech APIs, for push-to-talk dictation and read aloud. Nothing here touches `window` at import
// or during render: support is decided after mount, so the server and the first client render agree.

/** The parts of a SpeechRecognition instance the dictation hook uses. */
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  processLocally?: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}

type RecognitionCtor = new () => Recognition;

/** The SpeechRecognition constructor, read at call time (prefixed in Chrome and Safari), or null. */
function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function pageLang(): string {
  if (typeof document === 'undefined') return '';
  return document.documentElement.lang || (typeof navigator !== 'undefined' ? navigator.language : '') || '';
}

/** Dictation stops by itself after this long. */
export const DICTATION_MAX_MS = 30_000;

export interface DictationOptions {
  /** The language to hear (a BCP 47 tag). Default: the page's `lang`, else the browser's language. */
  lang?: string;
  /** Called as words arrive. `final` false: the phrase heard so far, which replaces the previous interim text.
   *  `final` true: a finished phrase to keep. */
  onText: (text: string, final: boolean) => void;
}

export interface Dictation {
  /** The browser offers speech recognition. False on the server and until mounted. */
  supported: boolean;
  /** Listening right now. */
  listening: boolean;
  /** On-device recognition was asked for (the browser has `processLocally`); null until the first start. */
  onDevice: boolean | null;
  /** Starts listening. Call it only from a user gesture (a click or a pointer press): the hook never starts by
   *  itself. Does nothing when unsupported or already listening. */
  start: () => void;
  /** Stops listening; words still in flight arrive as a final phrase. */
  stop: () => void;
  /** The last error code from the browser (`not-allowed`, `no-speech`, `network`), cleared on the next start. */
  error: string | null;
}

/** Push-to-talk dictation over the browser's SpeechRecognition. Interim results on; on-device recognition asked
 *  for where the browser offers it (`processLocally`); stops after 30 seconds, on `end`, or on unmount. It only
 *  hears: what to do with the text is the app's (a chat composer fills its box and never sends by itself). */
export function useDictation({ lang, onText }: DictationOptions): Dictation {
  const isClient = useIsClient();
  const supported = isClient && recognitionCtor() !== null;
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onDevice, setOnDevice] = useState<boolean | null>(null);
  const rec = useRef<Recognition | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onTextRef = useLatest(onText);

  const clear = () => {
    if (timer.current !== undefined) clearTimeout(timer.current);
    timer.current = undefined;
  };

  const stop = useCallback(() => {
    clear();
    const r = rec.current;
    if (!r) return;
    try {
      r.stop();
    } catch {
      // Already stopped.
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
    const local = 'processLocally' in r;
    if (local) r.processLocally = true;
    setOnDevice(local);
    r.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]!;
        const text = res[0].transcript;
        if (res.isFinal) onTextRef.current(text.trim(), true);
        else interim += text;
      }
      if (interim) onTextRef.current(interim.trim(), false);
    };
    r.onerror = (e) => setError(e.error ?? 'error');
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
      setError(err instanceof Error && err.name ? err.name : 'error');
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
          // Nothing to stop.
        }
      }
    },
    [],
  );

  return { supported, listening, onDevice, start, stop, error };
}

export interface Speech {
  /** The browser can read text aloud. False on the server and until mounted. */
  supported: boolean;
  /** Reading right now (this hook's text). */
  speaking: boolean;
  /** Reads the text aloud, cutting off anything already being read. */
  speak: (text: string) => void;
  /** Stops reading. */
  stop: () => void;
}

/** The voice to read with: an on-device (`localService`) voice in the page's language first, then any voice in
 *  that language, else null (the browser's default). */
export function pickSpeechVoice<V extends { lang: string; localService: boolean }>(voices: readonly V[], lang: string): V | null {
  const want = lang.toLowerCase();
  const base = want.split('-')[0] ?? '';
  const matches = (v: V, exact: boolean) => {
    const l = v.lang.toLowerCase().replace('_', '-');
    return exact ? l === want : l.split('-')[0] === base;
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

/** Read aloud over the browser's speechSynthesis, preferring an on-device voice in the page's language. Cancels
 *  what it is reading when the component unmounts. */
export function useSpeech(): Speech {
  const isClient = useIsClient();
  const supported = isClient && typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  const [speaking, setSpeaking] = useState(false);
  const current = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    if (!current.current) return;
    current.current = null;
    setSpeaking(false);
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Nothing to cancel.
    }
  }, []);

  const speak = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const lang = pageLang();
    if (lang) u.lang = lang;
    const voice = pickSpeechVoice(synth.getVoices?.() ?? [], lang || 'en');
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
          // Nothing to cancel.
        }
      }
    },
    [],
  );

  return { supported, speaking, speak, stop };
}
