import type { NewUnit, UnitRecord } from '@beesafe/shared';

export interface UnitsRepository {
  /**
   * The units a player can list: the ready-made ones in their content order, then the ones this player saved, in
   * the order they were saved. A database does this in its query, so no other player's units are read
   */
  listForPlayer(playerId: string): Promise<UnitRecord[]>;
  findById(id: string): Promise<UnitRecord | null>;
  /** Saves a new unit with a new ID, which is also written in the unit */
  create(input: NewUnit): Promise<UnitRecord>;
}
