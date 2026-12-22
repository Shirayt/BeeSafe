import type { StageNumber } from '@beesafe/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { queryKeys } from '../../api/query-keys.ts';

export interface NewlyDone {
  /** The stages finished since the player last saw this unit on the map */
  fresh: ReadonlySet<StageNumber>;
  /** How many were done then; null the first time the unit is shown */
  before: number | null;
}

/**
 * What changed since the unit was last on the map, so finishing a stage is seen once, on the way back from it. It
 * only compares the real scores with the ones shown before. That memory is in the QueryClient with the player's
 * other data: it is gone on a reload or when another player signs in, and nothing is saved. What was shown before is
 * read once for each unit chosen
 */
export function useNewlyDone(unitId: string, done: ReadonlyMap<StageNumber, number>): NewlyDone {
  const client = useQueryClient();
  const shownBefore = () => ({
    unitId,
    before: client.getQueryData<readonly StageNumber[]>(queryKeys.me.shownStages(unitId)) ?? null,
  });
  const [seen, setSeen] = useState(shownBefore);
  const { before } = seen;
  /* Another unit was chosen; or the progress was reset, and the next stage finished is new again */
  if (seen.unitId !== unitId) setSeen(shownBefore());
  else if (before?.some((n) => !done.has(n))) setSeen({ unitId, before: [...done.keys()] });

  useEffect(() => {
    const queryKey = queryKeys.me.shownStages(unitId);
    /* A game takes longer than an unused query is usually kept */
    client.setQueryDefaults(queryKey, { gcTime: Infinity });
    client.setQueryData<readonly StageNumber[]>(queryKey, [...done.keys()]);
  }, [client, unitId, done]);

  return {
    fresh: new Set(before ? [...done.keys()].filter((n) => !before.includes(n)) : []),
    before: before?.length ?? null,
  };
}
