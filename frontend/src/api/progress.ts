import type {
  JsonValue,
  SaveScoreRequest,
  SaveStageStateRequest,
  ScoreResponse,
  ScoresResponse,
  ScoreView,
  StageNumber,
  StageStateKey,
  StageStateResponse,
  StageStateView,
} from '@beesafe/shared';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { request, segment } from './http.ts';
import { queryKeys } from './query-keys.ts';
import { unitsV5Demo } from './units-mode.ts';

export const listScores = async (signal?: AbortSignal): Promise<ScoreView[]> =>
  (await request<ScoresResponse>('GET', '/me/scores', { signal })).scores;

/** Saves the XP of a finished stage; the server keeps the best, and answers with the score kept */
export const saveScore = async ({ unitId, stage, xp }: { unitId: string; stage: StageNumber; xp: number }) =>
  (
    await request<ScoreResponse>('PUT', `/me/scores/${segment(unitId)}/${segment(stage)}`, {
      body: { xp } satisfies SaveScoreRequest,
    })
  ).score;

/** Starts the unit again: deletes the player's scores and stage state in it */
export const resetUnitProgress = (unitId: string): Promise<void> =>
  request<undefined>('DELETE', `/me/units/${segment(unitId)}/progress`);

export const getStageState = async (unitId: string, key: StageStateKey, signal?: AbortSignal) =>
  (await request<StageStateResponse>('GET', `/me/units/${segment(unitId)}/state/${segment(key)}`, { signal }))
    .state;

export const saveStageState = async ({
  unitId,
  key,
  value,
}: {
  unitId: string;
  key: StageStateKey;
  value: JsonValue;
}): Promise<StageStateView | null> =>
  (
    await request<StageStateResponse>('PUT', `/me/units/${segment(unitId)}/state/${segment(key)}`, {
      /* The version 5 build says so, from a constant of the build: a tab still running another build never sends it */
      body: { value, ...(unitsV5Demo() && { units: 'v5' as const }) } satisfies SaveStageStateRequest,
    })
  ).state;

export const scoresQuery = () =>
  queryOptions({ queryKey: queryKeys.me.scores, queryFn: ({ signal }) => listScores(signal) });

export const stageStateQuery = (unitId: string, key: StageStateKey) =>
  queryOptions({
    queryKey: queryKeys.me.stageState(unitId, key),
    queryFn: ({ signal }) => getStageState(unitId, key, signal),
  });

export function useSaveScore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveScore,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.me.scores }),
  });
}

export function useResetUnitProgress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetUnitProgress,
    onSuccess: (_result, unitId) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.me.scores }),
        queryClient.invalidateQueries({ queryKey: queryKeys.me.unit(unitId) }),
      ]),
  });
}

/**
 * Saving what a stage keeps under `key` in a unit, the whole value each time. The cache has the new value at
 * once, so a page that opens again before the save ends shows it. The saves go one at a time, in order, so an
 * older value never arrives after a newer one; when the last one ends, the saved value is fetched again, which
 * also puts it back after a save that failed
 */
export function useSaveStageState(unitId: string, key: StageStateKey) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.me.stageState(unitId, key);
  return useMutation({
    mutationKey: queryKey,
    mutationFn: (value: JsonValue) => saveStageState({ unitId, key, value }),
    scope: { id: queryKey.join('/') },
    onMutate: async (value) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<StageStateView | null>(queryKey, {
        key,
        value,
        updatedAt: new Date().toISOString(),
      });
    },
    onSettled: () =>
      queryClient.isMutating({ mutationKey: queryKey }) === 1
        ? queryClient.invalidateQueries({ queryKey })
        : undefined,
  });
}
