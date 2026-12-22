import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { prefersReducedMotion } from '../stage/kit/reduced-motion.ts';

/* The page is settled before the map moves again to a stage that opened while the player was looking */
const SHOW_AFTER_MS = 150;

/* While the page is still loading (its fonts, QueenB's chat bee) the map and its cells may change their size */
const SETTLE_MS = 2000;

/* Where the middle of the stop goes in the map's part of the screen: low enough that the stages after it are seen above
   it, and never so low that its end is cut */
const PLACE = 0.62;
const MARGIN = 16;

const scrollerOf = (path: HTMLElement | null) => path?.closest<HTMLElement>('.map-scroll') ?? null;

/** Puts the stop QueenB is at in the lower middle of the map, with the next stages above it. The page does not move */
function showCurrent(path: HTMLElement | null, behavior: ScrollBehavior) {
  const scroller = scrollerOf(path);
  const row = path?.querySelector('.buddy')?.closest('.row');
  if (!scroller || !row) return;
  const box = row.getBoundingClientRect();
  const { top } = scroller.getBoundingClientRect();
  const place = Math.min(
    scroller.clientHeight * PLACE - box.height / 2,
    scroller.clientHeight - box.height - MARGIN,
  );
  scroller.scrollTo({ top: scroller.scrollTop + box.top - top - place, behavior });
}

/**
 * The path climbs, so its first stage is at the end of the map: the map opens at the player's current stage, and she
 * scrolls up to see what is next. Once for each unit shown, and never after that by itself, so it does not fight with
 * the player's own scrolling. The one exception is a stage whose score arrives just after the page opened, and only if
 * she has not touched the page yet.
 */
export function useShowCurrent(path: RefObject<HTMLElement | null>, progressed: boolean): void {
  const [progressedAtOpen] = useState(progressed);
  const touchedRef = useRef(false);

  /* Before the first paint, so it is not seen to jump */
  useLayoutEffect(() => {
    showCurrent(path.current, 'instant');
    /* A change of size is heard before it is painted, so the stage stays where it is */
    const observer = new ResizeObserver(() => {
      if (!touchedRef.current) showCurrent(path.current, 'instant');
    });
    for (const element of [scrollerOf(path.current), path.current]) if (element) observer.observe(element);
    const settled = setTimeout(() => {
      observer.disconnect();
    }, SETTLE_MS);
    return () => {
      clearTimeout(settled);
      observer.disconnect();
    };
  }, [path]);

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
    if (!progressed || progressedAtOpen) return;
    const timer = setTimeout(() => {
      if (!touchedRef.current) showCurrent(path.current, prefersReducedMotion() ? 'instant' : 'smooth');
    }, SHOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [path, progressed, progressedAtOpen]);
}
