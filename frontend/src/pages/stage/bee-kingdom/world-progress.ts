/* Which worlds of stage 2 are open, as wDone() and unlocked() in stage-2.js: the worlds finished are saved under
   the unit's 'worlds' state (a number), and each opens the next */
import type { JsonValue } from '@beesafe/shared';
import { WORLD_COUNT, type WorldIndex } from './worlds.ts';

/** How many worlds were finished, from the saved value (anything else is none, as +value || 0 was) */
export function finishedWorlds(saved: JsonValue | undefined): number {
  const count = typeof saved === 'number' ? saved : Number(saved);
  return Number.isFinite(count) && count > 0 ? Math.min(WORLD_COUNT, Math.floor(count)) : 0;
}

/** A world is open when the one before it is finished, or when the map's switch opens every stage */
export const isWorldOpen = (world: number, finished: number, allOpen: boolean): boolean =>
  world >= 0 && world < WORLD_COUNT && (world <= finished || allOpen);

/** The last open world: the map chooses it when it opens */
export function lastOpenWorld(finished: number, allOpen: boolean): WorldIndex {
  let last: WorldIndex = 0;
  for (let world = 0; world < WORLD_COUNT; world++)
    if (isWorldOpen(world, finished, allOpen)) last = world as WorldIndex;
  return last;
}
