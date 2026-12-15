/**
 * What opens QueenB's closet items: the player's progress, as legacy/js/shared/queenb.js counted it (stats,
 * earned, unlocked), but from the API instead of localStorage.
 */
import { STAGE_COUNT, type Player, type ScoreView } from '@beesafe/shared';
import type { ClosetItem, SlotItem, Unlock } from './items.ts';
import { SPECIAL_ITEMS } from './items.ts';

export interface BeeStats {
  /** The best XP of every stage of every unit, added up */
  xp: number;
  /** Units whose last stage has a score */
  certificates: number;
  /** Days in a row; 1 before the first visit is counted, as on the old site */
  streak: number;
}

export function beeStats(scores: readonly ScoreView[], player: Pick<Player, 'streak'>): BeeStats {
  return {
    xp: scores.reduce((sum, score) => sum + score.bestXp, 0),
    certificates: new Set(scores.filter((score) => score.stage === STAGE_COUNT).map((score) => score.unitId))
      .size,
    streak: Math.max(player.streak, 1),
  };
}

/** The progress is enough for the item, whatever the demo switch says */
export function isEarned(item: ClosetItem, stats: BeeStats): boolean {
  const { xp, certificates, streak }: Unlock = item.unlock ?? {};
  return (
    (xp === undefined || stats.xp >= xp) &&
    (certificates === undefined || stats.certificates >= certificates) &&
    (streak === undefined || stats.streak >= streak)
  );
}

/** The item can be worn: it is earned, or the demo switch opens every item (`player.allBeeItemsOpen`) */
export const isUnlocked = (item: ClosetItem, stats: BeeStats, allOpen: boolean): boolean =>
  allOpen || isEarned(item, stats);

export interface ClosetProgress {
  /** How many of the special items are open */
  open: number;
  total: number;
  /** The closed item that XP opens first, or null when none is left */
  next: (SlotItem & { xp: number }) | null;
}

export function closetProgress(stats: BeeStats, allOpen: boolean): ClosetProgress {
  const closed = SPECIAL_ITEMS.filter(({ item }) => !isUnlocked(item, stats, allOpen));
  const byXp = closed
    .flatMap((entry) => (entry.item.unlock?.xp === undefined ? [] : [{ ...entry, xp: entry.item.unlock.xp }]))
    .sort((a, b) => a.xp - b.xp);
  return { open: SPECIAL_ITEMS.length - closed.length, total: SPECIAL_ITEMS.length, next: byXp[0] ?? null };
}

/** The scores with `kept` in place of the score of its stage, as they are after it was saved */
export const scoresWith = (scores: readonly ScoreView[], kept: ScoreView): ScoreView[] => [
  ...scores.filter((score) => score.unitId !== kept.unitId || score.stage !== kept.stage),
  kept,
];

/** The special items the progress from `before` to `after` earned, in the closet's order (as qbUnlocks did) */
export const newlyEarned = (before: BeeStats, after: BeeStats): SlotItem[] =>
  SPECIAL_ITEMS.filter(({ item }) => !isEarned(item, before) && isEarned(item, after));
