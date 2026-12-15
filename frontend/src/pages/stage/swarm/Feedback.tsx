import { useEffect, useState } from 'react';
import { useBuddyReport } from '../../../queenb/buddy/use-buddy.ts';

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
  const report = useBuddyReport();
  /* QueenB reacts to a right or a wrong line; a line that is neither (no bubble near) is not for her */
  useEffect(() => {
    if (line?.kind) report({ type: line.kind === 'good' ? 'right' : 'wrong' });
  }, [line, report]);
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
        <div key={shown.id} className={`fb msg ${shown.kind}`}>
          <b>{shown.title}</b>
          {shown.text}
        </div>
      )}
    </div>
  );
}
