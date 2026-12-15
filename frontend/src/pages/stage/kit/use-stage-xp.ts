import { useCallback, useMemo, useRef, useState } from 'react';

export interface StageXp {
  /** The XP shown in the header */
  xp: number;
  /** Adds `delta` (or takes it away), never below 0, and gives the new XP at once, for a save in the same step */
  add: (delta: number) => number;
  /** Sets it (never below 0), for a stage that counts its XP as a total, and gives it at once */
  set: (value: number) => number;
  reset: () => void;
}

/** A stage's XP while it is played. The new value is known when it is changed, before React renders it */
export function useStageXp(): StageXp {
  const [xp, setXp] = useState(0);
  const xpRef = useRef(0);
  const set = useCallback((value: number) => {
    xpRef.current = Math.max(0, value);
    setXp(xpRef.current);
    return xpRef.current;
  }, []);
  const add = useCallback((delta: number) => set(xpRef.current + delta), [set]);
  const reset = useCallback(() => {
    set(0);
  }, [set]);
  return useMemo(() => ({ xp, add, set, reset }), [xp, add, set, reset]);
}
