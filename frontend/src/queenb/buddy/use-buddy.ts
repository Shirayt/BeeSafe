import type { StageNumber } from '@beesafe/shared';
import { useCallback, useEffect, useEffectEvent } from 'react';
import type { StageLines } from '../../pages/stage/kit/stage-lines.ts';
import { useBuddyBus } from './buddy-context.ts';
import type { BuddyEvent } from './buddy-bus.ts';

/** The page is the map or the closet: QueenB's bee is there, with her lines for it */
export function useBuddyPlace(kind: 'map' | 'closet'): void {
  const bus = useBuddyBus();
  useEffect(() => {
    const place = { kind } as const;
    bus.setPlace(place);
    return () => {
      bus.clearPlace(place);
    };
  }, [bus, kind]);
}

/** The page is a stage: her hints are the stage's own (`lines`), or the general ones */
export function useBuddyStagePlace(
  stage: StageNumber,
  unitId: string,
  lines: StageLines | undefined,
  idleHint = true,
): void {
  const bus = useBuddyBus();
  useEffect(() => {
    const place = { kind: 'stage', stage, unitId, lines, idleHint } as const;
    bus.setPlace(place);
    return () => {
      bus.clearPlace(place);
    };
  }, [bus, lines, stage, unitId, idleHint]);
}

/** What a page tells QueenB: `report({ type: 'right' })` */
export function useBuddyReport(): (event: BuddyEvent) => void {
  const bus = useBuddyBus();
  return useCallback(
    (event) => {
      bus.emit(event);
    },
    [bus],
  );
}

/** Hears what the bee does (a game pauses when she is pressed). The newest handler is called */
export function useBuddyListener(handler: (event: BuddyEvent) => void): void {
  const bus = useBuddyBus();
  const onEvent = useEffectEvent(handler);
  useEffect(
    () =>
      bus.on((event) => {
        onEvent(event);
      }),
    [bus],
  );
}

/**
 * While a game is flying, `body.playing` is set: on a narrow screen the stage's CSS hides the bee so it does not
 * catch a drag over the arena (swarm.css)
 */
export function useFlying(flying: boolean): void {
  useEffect(() => {
    if (!flying) return;
    document.body.classList.add('playing');
    return () => {
      document.body.classList.remove('playing');
    };
  }, [flying]);
}
