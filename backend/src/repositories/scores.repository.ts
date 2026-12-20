import type { StageNumber, StageScore } from '@beesafe/shared';

/** What tells one score from another: there is one per player, unit and stage */
export interface ScoreId {
  playerId: string;
  unitId: string;
  stage: StageNumber;
}

export interface ScoresRepository {
  /** Every score of the player, in every unit, in no particular order */
  listByPlayer(playerId: string): Promise<StageScore[]>;
  /** Every score of all these players, read in one go however many there are, in no particular order */
  listByPlayers(playerIds: readonly string[]): Promise<StageScore[]>;
  find(key: ScoreId): Promise<StageScore | null>;
  /**
   * Saves the XP as the score of this player, unit and stage, unless the score saved is as high or higher, and
   * returns the score kept. The check and the save are one step (in a database, one upsert with a condition), so
   * two saves at the same time cannot leave the lower XP
   */
  saveBest(score: ScoreId & { bestXp: number }): Promise<StageScore>;
  /** Deletes the player's scores in one unit; returns how many were deleted */
  deleteByUnit(playerId: string, unitId: string): Promise<number>;
}
