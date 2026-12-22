import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react';
import type { Expression } from '../queenb/drawing.ts';
import { QueenB, type QueenBProps } from '../queenb/QueenB.tsx';

export interface QueenSaysProps {
  look: QueenBProps['look'];
  expression?: Expression;
  /** A new number plays her little jump once (a choice made in the welcome) */
  pop?: number;
  /** Joy at the end of the welcome: she bounces and the honey sparkles around her */
  celebrate?: boolean;
  /** A press on her or on her bubble (the welcome shows the whole line at once) */
  onPress?: () => void;
  /** What she says */
  children: ReactNode;
}

/**
 * QueenB with what she says in a bubble beside her, on the login, in the welcome and wherever she speaks to the
 * student. The bubble's tail points at her mouth, on every screen: she is at the start of the line, the bubble after
 * her, and the tail is as high as her mouth (styles/says.css)
 */
export function QueenSays({
  look,
  expression = 'happy',
  pop = 0,
  celebrate = false,
  onPress,
  children,
}: QueenSaysProps) {
  const ref = useRef<HTMLDivElement>(null);
  const press = useEffectEvent(() => {
    onPress?.();
  });
  /* Pressing to see the whole line is a shortcut for the eyes only: the line is read whole by screen readers from the
     start, so no button is added for it */
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const listener = () => {
      press();
    };
    element.addEventListener('click', listener);
    return () => {
      element.removeEventListener('click', listener);
    };
  }, []);
  return (
    <div ref={ref} className={celebrate ? 'says is-celebrating' : 'says'}>
      <div className="says-bee">
        <QueenB key={pop} look={look} expression={expression} pop={pop > 0} />
        {celebrate && (
          <span className="says-sparkles" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
      <div className="says-bubble">{children}</div>
    </div>
  );
}
