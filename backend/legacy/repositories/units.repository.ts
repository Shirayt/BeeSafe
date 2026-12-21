import type { NewUnit, UnitRecord } from '@beesafe/shared/legacy';
import type { SharedRepositories } from '../../src/repositories/repositories.ts';

export interface LegacyRepositories extends SharedRepositories {
  units: UnitsRepository;
}

export interface UnitsRepository {
  /**
   * The units a player can list: the ready-made ones in their content order, then the ones this player saved, in
   * the order they were saved. A database does this in its query, so no other player's units are read
   */
  listForPlayer(playerId: string, lang?: string): Promise<UnitRecord[]>;
  /**
   * With `lang`, each unit in that language when it has an approved translation, and otherwise as it was written
   * (the same for both methods). Without it, every unit as it was written
   */
  findById(id: string, lang?: string): Promise<UnitRecord | null>;
  /** Saves a new unit with a new ID, which is also written in the unit */
  create(input: NewUnit): Promise<UnitRecord>;
}
