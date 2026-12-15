import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { FlightPath } from './flight-path.ts';

export interface FlightProps {
  flight: FlightPath;
  /** Its size and opacity when it arrives */
  endScale: number;
  endOpacity: number;
}

/* The browser must paint it where it starts before it moves, so the page's CSS transition plays. The page takes it
   away when the transition is over */
export function Flight({ flight, endScale, endOpacity }: FlightProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { from, to } = flight;
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        const element = ref.current;
        if (!element) return;
        element.style.transform = `translate(${String(to.left - from.left)}px,${String(to.top - from.top)}px) scale(${String(endScale)})`;
        element.style.opacity = String(endOpacity);
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [from.left, from.top, to.left, to.top, endScale, endOpacity]);
  /* Over the whole page, as the old pages added it to <body> */
  return createPortal(
    <div className="fly" ref={ref} style={{ left: from.left, top: from.top }}>
      {flight.text}
    </div>,
    document.body,
  );
}
