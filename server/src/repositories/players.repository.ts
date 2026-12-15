import type { Player, PlayerChanges } from '@beesafe/shared';

export interface PlayersRepository {
  findById(id: string): Promise<Player | null>;
  /** The player with this ID, created with the starting values when there is none. Safe to call twice at once */
  findOrCreate(id: string): Promise<Player>;
  /**
   * Changes only the fields given, in one step; null when there is no such player. `beeLook` changes only the slots
   * given, and a slot given as null is removed (in a database: jsonb `||`, then the nulls stripped)
   */
  update(id: string, changes: PlayerChanges): Promise<Player | null>;
}
