import { useEffect, useState } from 'react';

/* A word, then the space after it, every WORD_MS: fast enough for a child not to wait, slow enough to feel spoken */
const WORD_MS = 75;

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Typing {
  /** What is written so far */
  typed: string;
  /** What is still to come. It is on the page too, unseen, so the bubble has its whole size from the start */
  rest: string;
  done: boolean;
  /** Shows the whole text at once */
  finish: () => void;
}

/**
 * `text`, written out word by word, as QueenB says it. Whole words, so Arabic letters join as they should while
 * the text comes. A new text starts again; with less motion asked for, the whole text shows at once
 */
export function useTyping(text: string): Typing {
  const parts = text.split(/(\s+)/);
  const [state, setState] = useState(() => ({ text, shown: reducedMotion() ? parts.length : 0 }));
  if (state.text !== text) setState({ text, shown: reducedMotion() ? parts.length : 0 });
  const shown = state.text === text ? state.shown : 0;
  const done = shown >= parts.length;
  useEffect(() => {
    if (done) return undefined;
    const timer = setTimeout(() => {
      setState((before) => (before.text === text ? { text, shown: before.shown + 2 } : before));
    }, WORD_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [done, shown, text]);
  return {
    typed: parts.slice(0, shown).join(''),
    rest: parts.slice(shown).join(''),
    done,
    finish: () => {
      setState({ text, shown: parts.length });
    },
  };
}
