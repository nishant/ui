import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DICTATION_MAX_MS, pickSpeechVoice, useDictation, useSpeech } from './voice';

type W = Record<string, unknown>;

class FakeRec {
  static last: FakeRec | null = null;
  lang = '';
  interimResults = false;
  continuous = false;
  processLocally = false;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: { error?: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => this.onend?.());
  abort = vi.fn();
  constructor() {
    FakeRec.last = this;
  }
}

/** A recognition result list as the browser sends it. */
function results(resultIndex: number, rows: [string, boolean][]) {
  return { resultIndex, results: rows.map(([t, isFinal]) => ({ isFinal, 0: { transcript: t } })) };
}

afterEach(() => {
  delete (window as unknown as W).SpeechRecognition;
  delete (window as unknown as W).webkitSpeechRecognition;
  delete (window as unknown as W).speechSynthesis;
  delete (window as unknown as W).SpeechSynthesisUtterance;
  delete (globalThis as unknown as W).SpeechSynthesisUtterance;
  vi.useRealTimers();
  FakeRec.last = null;
});

describe('useDictation', () => {
  it('is unsupported without the API and never touches window on the server', () => {
    const { result } = renderHook(() => useDictation({ onText: () => undefined }));
    expect(result.current.supported).toBe(false);
    act(() => result.current.start());
    expect(result.current.listening).toBe(false);
    function Probe() {
      return <span>{String(useDictation({ onText: () => undefined }).supported)}</span>;
    }
    (window as unknown as W).SpeechRecognition = FakeRec;
    expect(renderToString(<Probe />)).toContain('false');
  });

  it('starts only when asked, asks for on-device recognition, sends interim and final text, and stops', () => {
    (window as unknown as W).webkitSpeechRecognition = FakeRec;
    const onText = vi.fn();
    const { result } = renderHook(() => useDictation({ lang: 'en-GB', onText }));
    expect(result.current.supported).toBe(true);
    expect(FakeRec.last).toBeNull();
    act(() => result.current.start());
    const rec = FakeRec.last!;
    expect(rec.start).toHaveBeenCalledTimes(1);
    expect(rec.processLocally).toBe(true);
    expect(rec.interimResults).toBe(true);
    expect(rec.lang).toBe('en-GB');
    expect(result.current.listening).toBe(true);
    expect(result.current.onDevice).toBe(true);
    act(() => rec.onresult!(results(0, [['hello wor', false]])));
    expect(onText).toHaveBeenLastCalledWith('hello wor', false);
    act(() => rec.onresult!(results(0, [['hello world ', true], ['and', false]])));
    expect(onText).toHaveBeenCalledWith('hello world', true);
    expect(onText).toHaveBeenLastCalledWith('and', false);
    act(() => result.current.stop());
    expect(rec.stop).toHaveBeenCalled();
    expect(result.current.listening).toBe(false);
  });

  it('does not set processLocally where the browser lacks it, and stops after 30 seconds', () => {
    vi.useFakeTimers();
    class Plain {
      static last: Plain | null = null;
      lang = '';
      interimResults = false;
      continuous = false;
      onresult = null;
      onerror: ((e: { error?: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start = vi.fn();
      stop = vi.fn(() => this.onend?.());
      abort = vi.fn();
      constructor() {
        Plain.last = this;
      }
    }
    (window as unknown as W).SpeechRecognition = Plain;
    const { result } = renderHook(() => useDictation({ onText: () => undefined }));
    act(() => result.current.start());
    const rec = Plain.last!;
    expect('processLocally' in rec).toBe(false);
    expect(result.current.onDevice).toBe(false);
    act(() => rec.onerror!({ error: 'no-speech' }));
    expect(result.current.error).toBe('no-speech');
    act(() => vi.advanceTimersByTime(DICTATION_MAX_MS - 1));
    expect(rec.stop).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(rec.stop).toHaveBeenCalledTimes(1);
    expect(result.current.listening).toBe(false);
  });

  it('aborts on unmount', () => {
    (window as unknown as W).SpeechRecognition = FakeRec;
    const { result, unmount } = renderHook(() => useDictation({ onText: () => undefined }));
    act(() => result.current.start());
    const rec = FakeRec.last!;
    unmount();
    expect(rec.abort).toHaveBeenCalled();
  });
});

describe('useSpeech', () => {
  function fakeSynth(voices: { name: string; lang: string; localService: boolean }[]) {
    const spoken: { text: string; voice: unknown; onend: (() => void) | null }[] = [];
    class Utterance {
      text: string;
      lang = '';
      voice: unknown = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    const synth = {
      speak: vi.fn((u: Utterance) => spoken.push(u)),
      cancel: vi.fn(),
      getVoices: () => voices,
    };
    (window as unknown as W).speechSynthesis = synth;
    (globalThis as unknown as W).SpeechSynthesisUtterance = Utterance;
    return { synth, spoken };
  }

  it('reads with a local voice in the page language, reports speaking, and cancels on unmount', () => {
    document.documentElement.lang = 'en-US';
    const { synth, spoken } = fakeSynth([
      { name: 'Remote', lang: 'en-US', localService: false },
      { name: 'Local FR', lang: 'fr-FR', localService: true },
      { name: 'Local', lang: 'en-US', localService: true },
    ]);
    const { result, unmount } = renderHook(() => useSpeech());
    expect(result.current.supported).toBe(true);
    act(() => result.current.speak('Hello there'));
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(spoken[0]!.text).toBe('Hello there');
    expect((spoken[0]!.voice as { name: string }).name).toBe('Local');
    expect(result.current.speaking).toBe(true);
    act(() => spoken[0]!.onend!());
    expect(result.current.speaking).toBe(false);
    act(() => result.current.speak('Again'));
    synth.cancel.mockClear();
    unmount();
    expect(synth.cancel).toHaveBeenCalled();
    document.documentElement.lang = '';
  });

  it('stop cancels; unsupported without speechSynthesis', () => {
    const { synth } = fakeSynth([]);
    const { result } = renderHook(() => useSpeech());
    act(() => result.current.speak('x'));
    act(() => result.current.stop());
    expect(synth.cancel).toHaveBeenCalled();
    expect(result.current.speaking).toBe(false);
    delete (window as unknown as W).speechSynthesis;
    const { result: r2 } = renderHook(() => useSpeech());
    expect(r2.current.supported).toBe(false);
  });

  it('pickSpeechVoice prefers local, then exact language, then base language', () => {
    const v = (lang: string, localService: boolean) => ({ lang, localService });
    expect(pickSpeechVoice([v('en-US', false), v('en-GB', true)], 'en-US')).toEqual(v('en-GB', true));
    expect(pickSpeechVoice([v('en-GB', false), v('en-US', false)], 'en-US')).toEqual(v('en-US', false));
    expect(pickSpeechVoice([v('fr-FR', true)], 'en-US')).toBeNull();
  });
});

