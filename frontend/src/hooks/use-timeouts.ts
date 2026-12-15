import { useEffect, useMemo, useRef } from 'react';

export interface Timeouts {
  /** Runs `run` in `ms` milliseconds, unless the component is gone by then or `clear` is called */
  after: (run: () => void, ms: number) => void;
  /** Cancels every timer not yet run */
  clear: () => void;
}

/**
 * Timers that end with the component: a game's delays (a clue flying to its slot, the end after the last clue)
 * must not run on a page that is already closed
 */
export function useTimeouts(): Timeouts {
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(null);
  const timeouts = useMemo<Timeouts>(() => {
    const timers = () => (timersRef.current ??= new Set());
    return {
      after: (run, ms) => {
        const timer = setTimeout(() => {
          timers().delete(timer);
          run();
        }, ms);
        timers().add(timer);
      },
      clear: () => {
        for (const timer of timers()) clearTimeout(timer);
        timers().clear();
      },
    };
  }, []);
  useEffect(() => timeouts.clear, [timeouts]);
  return timeouts;
}
