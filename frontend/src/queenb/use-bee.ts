import type { Player, ScoreView } from '@beesafe/shared';
import { useSuspenseQueries } from '@tanstack/react-query';
import { meQuery } from '../api/me.ts';
import { scoresQuery } from '../api/progress.ts';
import { fullLook, type FullLook } from './items.ts';
import { beeStats, type BeeStats } from './unlock.ts';

export interface Bee {
  player: Player;
  /** The player's best XP in every stage of every unit */
  scores: ScoreView[];
  /** What she wears, with an item in every slot */
  look: FullLook;
  /** The progress that opens the closet's items */
  stats: BeeStats;
  /** The demo switch: every item is open */
  allOpen: boolean;
}

/** QueenB as the player dressed her, and the progress that opens her items. The player and the scores load together */
export function useBee(): Bee {
  const [{ data: player }, { data: scores }] = useSuspenseQueries({ queries: [meQuery(), scoresQuery()] });
  return {
    player,
    scores,
    look: fullLook(player.beeLook),
    stats: beeStats(scores, player),
    allOpen: player.allBeeItemsOpen,
  };
}
