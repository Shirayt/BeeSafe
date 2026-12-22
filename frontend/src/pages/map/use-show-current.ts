import { useEffect, useRef, type RefObject } from 'react';
import { prefersReducedMotion } from '../stage/kit/reduced-motion.ts';

/* QueenB leaves the stage just finished when the next one opens (StagePath's FLIGHT): the page goes with her */
const FOLLOW_AFTER_MS = 1100;

/**
 * The path goes down from its first stage, so the page opens at its top, with the units and the first stages, and
 * never moves by itself on the way in. When a stage was just finished, it follows QueenB down to the next one, but only
 * when that one is out of sight and the player has not touched the page yet, so it never fights with her own scrolling
 */
export function useShowCurrent(path: RefObject<HTMLElement | null>, progressed: boolean): void {
  const touchedRef = useRef(false);

  useEffect(() => {
    const touched = () => {
      touchedRef.current = true;
    };
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    for (const event of events) window.addEventListener(event, touched, { passive: true });
    return () => {
      for (const event of events) window.removeEventListener(event, touched);
    };
  }, []);

  useEffect(() => {
    if (!progressed) return undefined;
    const timer = setTimeout(() => {
      const row = path.current?.querySelector('.buddy')?.closest('.row');
      if (!row || touchedRef.current) return;
      const { top, bottom } = row.getBoundingClientRect();
      if (top >= 0 && bottom <= window.innerHeight) return;
      row.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    }, FOLLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [path, progressed]);
}
