import { useLayoutEffect, useState, type RefObject } from 'react';
import { prefersReducedMotion } from '../pages/stage/kit/reduced-motion.ts';

export interface ScrollEdges {
  /** There is more of the row before what is seen, towards its start */
  before: boolean;
  /** And after it */
  after: boolean;
}

/**
 * Which ends of a row that scrolls to the side have more than is seen. scrollLeft goes from 0 at the start to the
 * end in both directions (towards minus from right to left), so its size is how far the row has moved. A small bar
 * that shows how much is seen and where gets it in its CSS variables --seen and --moved, so scrolling does not
 * render the row again. The home page's row of units and the closet's tabs use it
 */
export function useScrollEdges(
  list: RefObject<HTMLElement | null>,
  bar: RefObject<HTMLElement | null>,
  /** How many items the row has: measured again when it changes, as the row's own size may not */
  count = 0,
): ScrollEdges {
  const [edges, setEdges] = useState<ScrollEdges>({ before: false, after: false });
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return undefined;
    const measure = () => {
      const moved = Math.abs(element.scrollLeft);
      const hidden = element.scrollWidth - element.clientWidth;
      const before = moved > 1;
      const after = hidden - moved > 1;
      setEdges((old) => (old.before === before && old.after === after ? old : { before, after }));
      bar.current?.style.setProperty(
        '--seen',
        String(element.clientWidth / Math.max(1, element.scrollWidth)),
      );
      bar.current?.style.setProperty('--moved', String(hidden > 0 ? moved / hidden : 0));
    };
    measure();
    element.addEventListener('scroll', measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      element.removeEventListener('scroll', measure);
      observer.disconnect();
    };
  }, [list, bar, count]);
  return edges;
}

/** Scrolls a row most of its width on, towards its end (1) or its start (-1), in the page's direction */
export function scrollRow(list: HTMLElement, towards: 1 | -1): void {
  const rtl = getComputedStyle(list).direction === 'rtl';
  list.scrollBy({
    left: towards * (rtl ? -1 : 1) * list.clientWidth * 0.75,
    behavior: prefersReducedMotion() ? 'instant' : 'smooth',
  });
}

/** Brings an item of a row into view, only moving the row (scrollIntoView could move the page too) */
export function keepInRow(list: HTMLElement, item: Element, smooth: boolean): void {
  const row = list.getBoundingClientRect();
  const cell = item.getBoundingClientRect();
  const margin = Math.min(48, row.width / 6);
  let left = 0;
  if (cell.left < row.left + margin) left = cell.left - row.left - margin;
  else if (cell.right > row.right - margin) left = cell.right - row.right + margin;
  if (left !== 0) list.scrollBy({ left, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'instant' });
}
