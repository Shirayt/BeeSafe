import type { JsonValue, StageState, StageStateKey } from '@beesafe/shared';

/** What tells one saved state from another: there is one per player, unit and key */
export interface StageStateId {
  playerId: string;
  unitId: string;
  key: StageStateKey;
}

export interface StageStateRepository {
  find(key: StageStateId): Promise<StageState | null>;
  /** Saves the value under this player, unit and key, in place of the one before */
  save(state: StageStateId & { value: JsonValue }): Promise<StageState>;
  /** Deletes what every stage saved for the player in one unit; returns how many were deleted */
  deleteByUnit(playerId: string, unitId: string): Promise<number>;
}
