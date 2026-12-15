// QueenB's moves for the tests of stage 2: put her and a creature in place, and make one decision in one step
import type { KingdomMessage } from '../content/types.ts';
import type { Creature, KingdomGame } from '../pages/stage/bee-kingdom/kingdom-game.ts';
import { TILE } from '../pages/stage/bee-kingdom/worlds.ts';

/** QueenB standing on the roof at column `c` */
export function standAt(game: KingdomGame, c: number) {
  Object.assign(game.player, { x: c * TILE, y: game.roofAt(c) * TILE - 15, vx: 0, vy: 0, on: true });
}

/** The only creature left in the world, on the roof at column `c`, carrying `message` */
export function onlyCreature(game: KingdomGame, c: number, message: Partial<KingdomMessage>): Creature {
  const creature = game.creatures.find((each) => each.kind === 'lady');
  if (!creature) throw new Error('No lady');
  Object.assign(creature, {
    x: c * TILE,
    y: game.roofAt(c) * TILE - 12,
    x0: (c - 3) * TILE,
    x1: (c + 3) * TILE,
    message: { from: 'מישהו', text: 'הודעה', why: 'כי', flag: false, ...message },
  });
  game.creatures = [creature];
  return creature;
}

/** QueenB walks into the creature from its left */
export function touchFromSide(game: KingdomGame, creature: Creature) {
  standAt(game, creature.x / TILE);
  game.player.x = creature.x - 10;
  game.step();
}

/** QueenB comes down on the creature from above */
export function landOn(game: KingdomGame, creature: Creature) {
  Object.assign(game.player, { x: creature.x, y: creature.y - 14, vx: 0, vy: 3, on: false });
  game.step();
}
