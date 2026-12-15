import { useEffect, useState } from 'react';

export interface MessageLine {
  /** Changes with every line, so the same text twice is shown (and its animation played) twice */
  id: number;
  title: string;
  text: string;
  /** The border's colour: right or wrong */
  kind: 'good' | 'bad';
  /** How long it stays */
  ms: number;
}

/** The line at the top of the screen, as msg() in stage-2.js showed it. Screen readers announce it */
export function GameMessage({ line }: { line: MessageLine | null }) {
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
    <div aria-live="polite">
      {shown && (
        <div key={shown.id} className={`msg ${shown.kind}`}>
          <b>{shown.title}</b>
          {shown.text}
        </div>
      )}
    </div>
  );
}
