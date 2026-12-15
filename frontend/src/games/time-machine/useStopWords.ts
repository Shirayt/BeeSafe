/* Stopping the time with the voice: the browser's speech recognition listens for the stop words
   (STORY.stopWords). The browser may send the voice to an outside service; locales say so to the player. */
import { useCallback, useEffect, useRef, useState } from 'react';

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type RecognitionClass = new () => Recognition;

const SpeechRecognition: RecognitionClass | undefined =
  typeof window === 'undefined'
    ? undefined
    : ((window as unknown as Record<string, RecognitionClass | undefined>).SpeechRecognition ??
      (window as unknown as Record<string, RecognitionClass | undefined>).webkitSpeechRecognition);

export type MicStatus = 'off' | 'waiting' | 'listening';

/* The error names of the Web Speech API, and the key in locales (stage3.mic.*) that explains each */
const ERROR_KEYS: Record<string, string> = {
  'not-allowed': 'notAllowed',
  'service-not-allowed': 'notAllowed',
  'audio-capture': 'noMicrophone',
  'language-not-supported': 'languageNotSupported',
  network: 'network',
};

export function useStopWords(lang: string, words: string[], onStop: () => void) {
  const [status, setStatus] = useState<MicStatus>('off');
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const session = useRef<Recognition | null>(null);
  const wanted = useRef(false);
  const stopRef = useRef(onStop);
  stopRef.current = onStop;

  const stop = useCallback(() => {
    wanted.current = false;
    session.current?.stop();
    session.current = null;
    setStatus('off');
  }, []);

  const start = useCallback(() => {
    if (!SpeechRecognition || session.current) return;
    wanted.current = true;
    setErrorKey(null);
    const r = new SpeechRecognition();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    const folded = words.map((w) => w.toLowerCase());
    r.onstart = () => setStatus('listening');
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const said = e.results[i][0].transcript.toLowerCase();
        if (folded.some((w) => said.includes(w))) {
          stopRef.current();
          return;
        }
      }
    };
    r.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      setErrorKey(ERROR_KEYS[e.error] ?? 'failed');
      wanted.current = false;
    };
    /* The browser ends a session after a silence. While it is wanted, start a new one */
    r.onend = () => {
      session.current = null;
      if (wanted.current) start();
      else setStatus('off');
    };
    session.current = r;
    setStatus('waiting');
    try {
      r.start();
    } catch {
      setErrorKey('failed');
      stop();
    }
  }, [lang, words, stop]);

  /* The microphone goes off when the tab is hidden, and when the component leaves */
  useEffect(() => {
    const onHidden = () => {
      if (document.hidden && wanted.current) {
        stop();
        setErrorKey('tabHidden');
      }
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      stop();
    };
  }, [stop]);

  return { supported: Boolean(SpeechRecognition), status, errorKey, start, stop };
}
