import { STAGES, type ScoreView } from '@beesafe/shared';

/**
 * The one rule for a finished unit: every one of its stages has a score. The last stage alone is not enough, as any
 * stage can be opened by its address
 */
export function isUnitFinished(scores: readonly ScoreView[], unitId: string): boolean {
  const done = new Set(scores.filter((score) => score.unitId === unitId).map((score) => score.stage));
  return STAGES.every(({ n }) => done.has(n));
}

/** How many units the player finished: each gives a certificate */
export const finishedUnitCount = (scores: readonly ScoreView[]): number =>
  [...new Set(scores.map((score) => score.unitId))].filter((unitId) => isUnitFinished(scores, unitId)).length;
