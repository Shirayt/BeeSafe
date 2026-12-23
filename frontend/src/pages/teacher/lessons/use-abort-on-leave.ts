import { useEffect, useRef, useState } from 'react';

/** Signals for the slow requests of a page: leaving it aborts the one that runs */
export function useAbortOnLeave(): () => AbortSignal {
  const runningRef = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      runningRef.current?.abort();
    },
    [],
  );
  const [start] = useState(() => () => {
    runningRef.current = new AbortController();
    return runningRef.current.signal;
  });
  return start;
}
