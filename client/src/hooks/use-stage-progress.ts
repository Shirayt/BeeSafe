import type { StageNumber } from '@beesafe/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { meQuery } from '../api/me.ts';
import { scoresQuery, useSaveScore } from '../api/progress.ts';
import type { SlotItem } from '../queenb/items.ts';
import { beeStats, newlyEarned, scoresWith } from '../queenb/unlock.ts';
import { useTimeouts } from './use-timeouts.ts';

/** How long after the stage's end the items it opened are shown (as stage-progress.js waited) */
export const UNLOCK_DELAY_MS = 1600;

/**
 * Saving a stage's XP when it is finished; the server keeps the best. QueenB's items that the score kept opens
 * are in `unlocked`, a moment later, until `closeUnlocked`. A stage that goes on giving XP after its end calls
 * saveXp again
 */
export function useStageProgress(unitId: string, stage: StageNumber) {
  const queryClient = useQueryClient();
  const { mutate, isPending, isError, error } = useSaveScore();
  const timeouts = useTimeouts();
  const [unlocked, setUnlocked] = useState<readonly SlotItem[]>([]);

  const saveXp = useCallback(
    (xp: number) => {
      /* The numbers before the save, from the cache: the page has them, as the student pages load them first */
      const player = queryClient.getQueryData(meQuery().queryKey);
      const scores = queryClient.getQueryData(scoresQuery().queryKey);
      mutate(
        { unitId, stage, xp },
        {
          onSuccess: (kept) => {
            if (!player || !scores) return;
            const opened = newlyEarned(beeStats(scores, player), beeStats(scoresWith(scores, kept), player));
            if (opened.length)
              timeouts.after(() => {
                setUnlocked(opened);
              }, UNLOCK_DELAY_MS);
          },
        },
      );
    },
    [queryClient, mutate, timeouts, unitId, stage],
  );
  const closeUnlocked = useCallback(() => {
    setUnlocked([]);
  }, []);

  return { saveXp, isSaving: isPending, isError, error, unlocked, closeUnlocked };
}
