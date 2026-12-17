import { STAGES } from '../stages.ts';
import type { StageNumber } from '../model/progress.ts';

/** Count distinct required stages with a saved result, regardless of its score. */
export function completedStageCount(stages: Iterable<StageNumber>): number {
  const saved = new Set(stages);
  return STAGES.filter(({ n }) => saved.has(n)).length;
}
