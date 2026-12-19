/**
 * The messages each world of stage 2 plays, from a unit's `s2`. One rule, read by the game and by the validator, so
 * what the validator calls playable is what the game plays (docs/phone-catalog.md, Bee Kingdom).
 *
 * - The common pool is the unit's `s2.messages`, if it has one. A world with its own `messages` plays those instead.
 * - The game uses only the first `LIMITS_V5.messages.use` of a pool, and the basic level leaves out the `hardOnly` ones
 *   after that cut, not before it.
 * - The boss world plays its own `messages` when it has them, and otherwise every message of the other worlds (a
 *   pool two worlds share is there once).
 */
import { LIMITS_V5, type BeeKingdom, type SortMessage, type WorldId } from './unit-v5.ts';

/** The messages a world plays at most, before the level chooses among them */
export type KingdomPools = Readonly<Record<WorldId, readonly SortMessage[]>>;

export function kingdomWindow<T>(messages: readonly T[]): T[] {
  return messages.slice(0, LIMITS_V5.messages.use);
}
export function kingdomForLevel<T extends object>(messages: readonly T[], hard: boolean): T[] {
  return messages.filter((m) => hard || !('hardOnly' in m && m.hardOnly === true));
}
export function kingdomPools(s2: BeeKingdom): KingdomPools {
  const common = kingdomWindow(s2.messages ?? []);
  const own = (world: WorldId): readonly SortMessage[] | undefined => {
    const messages = s2.worlds?.find((entry) => entry.world === world)?.messages;
    return messages && kingdomWindow(messages);
  };
  const garden = own('garden') ?? common;
  const city = own('city') ?? common;
  const night = own('night') ?? common;
  const distinct = [...new Set([garden, city, night])];
  return { garden, city, night, boss: own('boss') ?? (distinct.length === 1 ? garden : distinct.flat()) };
}
