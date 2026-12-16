/**
 * The stages, in order. They are the same in every unit.
 *
 * - `key`: where the stage's content sits in a unit (`unit.s2`)
 * - `gameId`: which game the stage is; the unit template has one part per game (`games` in unit/schema.ts)
 *
 * What people see about a stage (its name, its goal, its page) belongs to the client, not here.
 */
export const STAGES = [
  { n: 1, key: 's1', gameId: 'evidence' },
  { n: 2, key: 's2', gameId: 'sort' },
  { n: 3, key: 's3', gameId: 'time-machine' },
  { n: 4, key: 's4', gameId: 'swarm' },
  { n: 5, key: 's5', gameId: 'memory' },
] as const;

export type Stage = (typeof STAGES)[number];
export type StageKey = Stage['key'];
export type GameId = Stage['gameId'];

export const STAGE_COUNT = STAGES.length;

/** The stage whose content is under `key` in a unit (`'s2'`), or null */
export const stageOfKey = (key: string): Stage | null => STAGES.find((stage) => stage.key === key) ?? null;
