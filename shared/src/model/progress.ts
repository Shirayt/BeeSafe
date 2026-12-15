/** What a player saved in a unit: the best XP of each stage, and what a stage saves beyond XP */
import type { Stage } from '../stages.ts';

export type StageNumber = Stage['n'];

/** The best XP of one player in one stage of one unit */
export interface StageScore {
  playerId: string;
  unitId: string;
  stage: StageNumber;
  bestXp: number;
  /** ISO 8601 */
  updatedAt: string;
}

/**
 * What a stage saves beyond XP, under its own key:
 * - `case`: stage 1, the cards and links on the case board
 * - `worlds`: stage 2, how many worlds are open
 */
export const STAGE_STATE_KEYS = ['case', 'worlds'] as const;
export type StageStateKey = (typeof STAGE_STATE_KEYS)[number];

/** Any value JSON can hold */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/** What one stage saved for one player in one unit. The value belongs to the stage, so it is any JSON */
export interface StageState {
  playerId: string;
  unitId: string;
  key: StageStateKey;
  value: JsonValue;
  /** ISO 8601 */
  updatedAt: string;
}
