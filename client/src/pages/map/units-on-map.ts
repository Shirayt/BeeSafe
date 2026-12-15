import {
  STAGE_COUNT,
  type ScoreView,
  type StageNumber,
  type StoredUnit,
  type UnitView,
} from '@beesafe/shared';

/** The colours of the units in the template, by their place on the map (the tint-N classes of map-extra.css) */
export const TINT_COUNT = 5;
export const tintClass = (index: number) => `tint-${String(index % TINT_COUNT)}`;

export const isDemo = (unit: StoredUnit): boolean => 'demo' in unit && unit.demo;

/**
 * The units of the map: the ones in the interface's language, and the player's current unit first when it is
 * not among them (a unit in another language), so it is always on the map. `index` is its place
 */
export function unitsOnMap(
  listed: readonly UnitView[],
  current: UnitView,
): { units: UnitView[]; index: number } {
  const units = listed.some((view) => view.unit.id === current.unit.id) ? [...listed] : [current, ...listed];
  return { units, index: units.findIndex((view) => view.unit.id === current.unit.id) };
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

/** How far each stage moves sideways on the path, in pixels; the pattern repeats (OFF in map.js) */
const OFFSETS = [0, 34, 58, 34, 0] as const;
export const stageOffset = (index: number): number => OFFSETS[index % OFFSETS.length] ?? 0;
