/**
 * Free speech fallback using the browser: Web Speech API for speech-to-text and speechSynthesis for
 * text-to-speech. Works in Chrome / Edge. Audio is processed by the browser vendor's service in Chrome,
 * so use this ONLY with staged / fake practice speech (never real customer recordings).
 */
import { useEffect, useRef, useState } from 'react';

export const SPEECH_LANG: Record<string, string> = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN', kn: 'kn-IN' };

export function sttSupported(): boolean {
  return typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export function useSpeechToText(lang: string) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const rec = useRef<any>(null);
  const onFinal = useRef<(t: string) => void>(() => {});

  useEffect(() => () => rec.current?.abort?.(), []);

  const start = (cb: (text: string) => void) => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return false;
    onFinal.current = cb;
    const r = new SR();
    r.lang = SPEECH_LANG[lang] ?? 'en-IN';
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e: any) => {
      let fin = '';
      let mid = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) fin += t;
        else mid += t;
      }
      setInterim(mid);
      if (fin.trim()) onFinal.current(fin.trim());
    };
    r.onend = () => {
      setListening(false);
      setInterim('');
    };
    r.onerror = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
    return true;
  };
  const stop = () => rec.current?.stop?.();
  return { listening, interim, start, stop, supported: sttSupported() };
}

export function speak(text: string, lang: string, opts: { rate?: number; pitch?: number; onEnd?: () => void } = {}) {
  if (!('speechSynthesis' in window)) {
    opts.onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = SPEECH_LANG[lang] ?? 'en-IN';
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((x) => x.lang === u.lang) ?? voices.find((x) => x.lang.startsWith(lang));
  if (v) u.voice = v;
  u.rate = opts.rate ?? 1;
  u.pitch = opts.pitch ?? 1;
  u.onend = () => opts.onEnd?.();
  u.onerror = () => opts.onEnd?.();
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}
