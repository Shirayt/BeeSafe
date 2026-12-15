import { useEffect, useState } from 'react';

export interface FeedbackLine {
  /** Changes with every line, so the same text twice is shown (and its animation played) twice */
  id: number;
  /** The border's colour: right, wrong, or neither */
  kind: 'good' | 'bad' | '';
  title: string;
  text: string;
  /** How long it stays */
  ms: number;
}

/**
 * The line at the bottom of the arena: what QueenB touched, and why. In HTML, so it is sharp and screen readers
 * announce it
 */
export function Feedback({ line }: { line: FeedbackLine | null }) {
  const [goneId, setGoneId] = useState<number | null>(null);
  useEffect(() => {
    if (!line) return;
    const timer = setTimeout(() => {
      setGoneId(line.id);
    }, line.ms);
    return () => {
      clearTimeout(timer);
    };
  }, [line]);
  const shown = line && line.id !== goneId ? line : null;
  return (
    <div id="fbBox" aria-live="polite">
      {shown && (
        /* "msg good" and "msg bad": the chat bee reacts to these classes (step 11) */
        <div key={shown.id} className={`fb msg ${shown.kind}`}>
          <b>{shown.title}</b>
          {shown.text}
        </div>
      )}
    </div>
  );
}
