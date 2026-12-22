import { STAGE_COUNT, type ScoreView, type StageNumber, type UnitViewV5 } from '@beesafe/shared';

export const isDemo = (unit: Pick<UnitViewV5['unit'], 'demo'>): boolean => unit.demo === true;

/**
 * The units of the map: the ones in the interface's language, and the player's current unit first when it is
 * not among them (a unit in another language), so it is always on the map
 */
export function unitsOnMap(listed: readonly UnitViewV5[], current: UnitViewV5): UnitViewV5[] {
  return listed.some((view) => view.unit.id === current.unit.id) ? [...listed] : [current, ...listed];
}

/** The best XP of each stage the player finished in a unit */
export function stageScores(scores: readonly ScoreView[], unitId: string): Map<StageNumber, number> {
  return new Map(
    scores.filter((score) => score.unitId === unitId).map((score) => [score.stage, score.bestXp]),
  );
}

/** How far a stage is on the path */
export type StageState = 'done' | 'current' | 'open' | 'locked';

/**
 * The state of every stage: done ones have a score; the first one not done is the current one; the rest are
 * locked, or open when the demo switch opens every stage
 */
export function stageStates(done: ReadonlyMap<StageNumber, number>, allOpen: boolean): StageState[] {
  const states: StageState[] = [];
  let currentFound = false;
  for (let n = 1; n <= STAGE_COUNT; n++) {
    if (done.has(n as StageNumber)) states.push('done');
    else if (!currentFound) {
      currentFound = true;
      states.push('current');
    } else states.push(allOpen ? 'open' : 'locked');
  }
  return states;
}
