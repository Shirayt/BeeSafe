import type {
  BeeSlot,
  Player,
  PlayerResponse,
  RecordVisitRequest,
  UpdatePlayerRequest,
} from '@beesafe/shared';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { request } from './http.ts';
import { queryKeys } from './query-keys.ts';
import { privateDataGeneration } from './session-boundary.ts';

export const getMe = async (signal?: AbortSignal): Promise<Player> =>
  (await request<PlayerResponse>('GET', '/me', { signal })).player;

/** Only the fields sent change (JSON Merge Patch); a bee slot sent as null goes back to the default */
export const updateMe = async (changes: UpdatePlayerRequest): Promise<Player> =>
  (
    await request<PlayerResponse>('PATCH', '/me', {
      body: changes,
      contentType: 'application/merge-patch+json',
    })
  ).player;

/** Counts today's visit for the streak. `today` is the player's own date, YYYY-MM-DD */
export const recordVisit = async (today: string): Promise<Player> =>
  (await request<PlayerResponse>('POST', '/me/visits', { body: { today } satisfies RecordVisitRequest }))
    .player;

export const meQuery = () =>
  queryOptions({ queryKey: queryKeys.me.player, queryFn: ({ signal }) => getMe(signal) });

/* The answer is the player as saved, so it replaces the cached one; there is nothing to fetch again */
function useSetPlayer() {
  const queryClient = useQueryClient();
  return (player: Player) => {
    queryClient.setQueryData(queryKeys.me.player, player);
  };
}

/** The player with `changes` made, as the server will make them: a bee slot sent as null goes back to the default */
export function applyChanges(player: Player, { beeLook = {}, ...rest }: UpdatePlayerRequest): Player {
  const slots = { ...player.beeLook, ...beeLook };
  const look = Object.fromEntries(
    Object.entries(slots).filter((entry): entry is [BeeSlot, string] => typeof entry[1] === 'string'),
  );
  return { ...player, ...rest, beeLook: look };
}

const UPDATE_ME = ['me', 'update'] as const;

/**
 * Changes the player. The change shows at once: it is written into the cache before the request (an optimistic
 * update), and a failed request puts the player back as it was (or fetches it again, when other changes were
 made since).
 *
 * Changes sent quickly one after another (dressing the bee) overlap. Then an answer may not have the changes
 * sent after it, so only the last one to finish touches the cache, and it fetches the player again instead of
 * trusting its own answer
 */
export function useUpdateMe() {
  const queryClient = useQueryClient();
  const isLast = () => queryClient.isMutating({ mutationKey: UPDATE_ME }) === 1;
  return useMutation({
    mutationKey: UPDATE_ME,
    mutationFn: updateMe,
    onMutate: async (changes) => {
      const generation = privateDataGeneration();
      const overlapped = !isLast();
      /* A fetch of the player already on its way would bring back the old one over this change */
      await queryClient.cancelQueries({ queryKey: queryKeys.me.player });
      const before = queryClient.getQueryData<Player>(queryKeys.me.player);
      if (before && generation === privateDataGeneration())
        queryClient.setQueryData(queryKeys.me.player, applyChanges(before, changes));
      return { before, overlapped, generation };
    },
    onError: (_error, _changes, context) => {
      if (context?.generation !== privateDataGeneration()) return undefined;
      if (context.before && !context.overlapped && isLast()) {
        queryClient.setQueryData(queryKeys.me.player, context.before);
        return undefined;
      }
      /* Other changes were made meanwhile: the player as it was would undo them, so it is fetched again */
      return queryClient.invalidateQueries({ queryKey: queryKeys.me.player });
    },
    onSuccess: (player, _changes, context) => {
      if (context.generation !== privateDataGeneration()) return undefined;
      if (!isLast()) return undefined;
      if (context.overlapped) return queryClient.invalidateQueries({ queryKey: queryKeys.me.player });
      queryClient.setQueryData(queryKeys.me.player, player);
      return undefined;
    },
  });
}

export function useRecordVisit() {
  return useMutation({ mutationFn: recordVisit, onSuccess: useSetPlayer() });
}
