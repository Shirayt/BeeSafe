/* Stopping the time with the voice: the browser's speech recognition listens for the stop words
   (`stopWords` in the content). The browser may send the voice to an outside service, and the brief says so */
import { useCallback, useEffect, useRef, useState } from 'react';

/** The part of the Web Speech API this uses (it is not in TypeScript's DOM types) */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type RecognitionClass = new () => Recognition;
type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionClass;
  webkitSpeechRecognition?: RecognitionClass;
};

/** The browser's recognition, or undefined when it has none (Firefox) */
const recognitionClass = (): RecognitionClass | undefined => {
  if (typeof window === 'undefined') return undefined;
  const speechWindow: SpeechWindow = window;
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
};

export type MicStatus = 'off' | 'waiting' | 'listening';

/** The key in `timeMachine.mic.*` that explains why the microphone is not listening */
export type MicErrorKey =
  'notAllowed' | 'noMicrophone' | 'languageNotSupported' | 'network' | 'failed' | 'tabHidden';

/** The error names of the Web Speech API, and the key that explains each */
const ERROR_KEYS: Readonly<Record<string, MicErrorKey>> = {
  'not-allowed': 'notAllowed',
  'service-not-allowed': 'notAllowed',
  'audio-capture': 'noMicrophone',
  'language-not-supported': 'languageNotSupported',
  network: 'network',
};

/** What a player said: does any stop word appear in it (in any case) */
export const saidStopWord = (said: string, words: readonly string[]): boolean => {
  const lower = said.toLowerCase();
  return words.some((word) => lower.includes(word.toLowerCase()));
};

/**
 * Listens for `words` in `lang` from `start()` until `stop()`, and calls `onStop` for each one heard. The browser
 * ends a session after a silence, so while it is wanted a new one starts. It goes off when the tab is hidden
 */
export function useStopWords(lang: string, words: readonly string[], onStop: () => void) {
  const Recognition = recognitionClass();
  const [status, setStatus] = useState<MicStatus>('off');
  const [errorKey, setErrorKey] = useState<MicErrorKey | null>(null);
  const sessionRef = useRef<Recognition | null>(null);
  const wantedRef = useRef(false);
  /* The browser ends a session after a silence: onend starts the next one, through this */
  const restartRef = useRef<() => void>(() => undefined);
  const onStopRef = useRef(onStop);
  useEffect(() => {
    onStopRef.current = onStop;
  }, [onStop]);

  const stop = useCallback(() => {
    wantedRef.current = false;
    sessionRef.current?.stop();
    sessionRef.current = null;
    setStatus('off');
  }, []);

  const begin = useCallback(() => {
    if (!Recognition || sessionRef.current) return;
    wantedRef.current = true;
    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onstart = () => {
      setStatus('listening');
    };
    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const said = event.results[i]?.[0]?.transcript ?? '';
        if (saidStopWord(said, words)) {
          onStopRef.current();
          return;
        }
      }
    };
    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      setErrorKey(ERROR_KEYS[event.error] ?? 'failed');
      wantedRef.current = false;
    };
    recognition.onend = () => {
      sessionRef.current = null;
      if (wantedRef.current) restartRef.current();
      else setStatus('off');
    };
    sessionRef.current = recognition;
    setStatus('waiting');
    try {
      recognition.start();
    } catch {
      setErrorKey('failed');
      stop();
    }
  }, [Recognition, lang, words, stop]);

  useEffect(() => {
    restartRef.current = begin;
  }, [begin]);

  const start = useCallback(() => {
    setErrorKey(null);
    begin();
  }, [begin]);

  /* The microphone goes off when the tab is hidden, and when the page goes */
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && wantedRef.current) {
        stop();
        setErrorKey('tabHidden');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [stop]);

  return { supported: Boolean(Recognition), status, errorKey, start, stop };
}
