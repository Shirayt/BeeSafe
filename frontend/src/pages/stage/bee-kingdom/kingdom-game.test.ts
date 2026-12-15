import { describe, expect, test } from 'vitest';
import { beeKingdom } from '../../../content/he/bee-kingdom.ts';
import type { KingdomMessage } from '../../../content/types.ts';
import { landOn, onlyCreature, standAt, touchFromSide } from '../../../test/kingdom-moves.ts';
import { READY_UNITS } from '../../../test/student-api.ts';
import { BOSS_HP, ORB_STEPS, ZAP_STRIKE } from './cloud-boss.ts';
import { Cell, KingdomGame, type Creature, type KingdomEvent } from './kingdom-game.ts';
import { kingdomPlanFor } from './kingdom-messages.ts';
import { FALL_Y, TILE, WORLDS, type WorldIndex } from './worlds.ts';

const stranger = READY_UNITS.find((view) => view.unit.id === 'stranger')?.unit;
if (!stranger) throw new Error('No unit stranger');
const PLAN = kingdomPlanFor(stranger, beeKingdom);

interface GameOptions {
  world?: WorldIndex;
  level?: 'easy' | 'hard';
}

/** A game in world `world`, chance always 0.42 */
function newGame({ world = 0, level = 'easy' }: GameOptions = {}) {
  const events: KingdomEvent[] = [];
  const game = new KingdomGame({
    plan: PLAN,
    level,
    random: () => 0.42,
    onEvent: (event) => events.push(event),
  });
  game.startWorld(world);
  return { game, events, types: () => events.map((event) => event.type) };
}

const steps = (game: KingdomGame, count: number) => {
  for (let i = 0; i < count; i++) game.step();
};

describe('a world', () => {
  test('is built from its layout: the roofs, the blocks, the drops, the jars and eleven creatures', () => {
    const { game } = newGame();
    expect(game.grid[11]?.[0]).toBe(Cell.Roof);
    expect(game.grid[12]?.[0]).toBe(Cell.Ground);
    expect(game.grid[11]?.[25]).toBe(Cell.Empty);
    expect(game.grid[8]?.[18]).toBe(Cell.Block);
    expect(game.drops).toHaveLength(WORLDS[0].arcs.reduce((sum, [, count]) => sum + count, 0));
    expect(game.jars).toHaveLength(2);
    expect(game.creatures).toHaveLength(11);
    expect(game.creatures.map((creature) => creature.x / TILE)).toEqual(WORLDS[0].creatures);
    expect(game.player).toMatchObject({ x: 3 * TILE, y: 9 * TILE });
    expect(game.state).toBe('play');
  });

  test('each level has its hearts; the basic one has no grey cases', () => {
    expect(newGame().game.hearts).toBe(3);
    const hard = newGame({ level: 'hard' }).game;
    expect(hard.hearts).toBe(2);
    expect(newGame().game.creatures.some((creature) => creature.message.hardOnly)).toBe(false);
  });

  test('the night has mushrooms, and the city platforms', () => {
    expect(newGame({ world: 2 }).game.grid[10]?.[16]).toBe(Cell.Mushroom);
    expect(newGame({ world: 1 }).game.platforms).toHaveLength(3);
  });

  test('time and the specks of a burst go on in every state; QueenB moves only in a world', () => {
    const { game } = newGame();
    game.toMap();
    game.puff(0, 0, '#FFFFFF', 3);
    game.keys.R = true;
    steps(game, 10);
    expect(game.t).toBe(10);
    expect(game.player.x).toBe(3 * TILE);
    steps(game, 50);
    expect(game.particles).toHaveLength(0);
  });
});

describe('QueenB’s moves', () => {
  test('she runs up to her top speed, and slows down when let go', () => {
    const { game } = newGame();
    game.keys.R = true;
    steps(game, 30);
    expect(game.player.vx).toBeCloseTo(1.9);
    expect(game.player.face).toBe(1);
    game.keys.R = false;
    steps(game, 30);
    expect(Math.abs(game.player.vx)).toBeLessThan(0.01);
  });

  test('a jump needs a new press; held on the way down, she glides', () => {
    const { game, types } = newGame();
    /* She starts above the roof, and lands first. Standing, she sinks a little and lands again every third step,
       as on the old page; the steps she may still jump in cover it */
    steps(game, 30);
    expect(game.player.coyote).toBeGreaterThan(0);
    game.keys.J = true;
    game.step();
    expect(game.player.vy).toBeCloseTo(-5.4);
    expect(types().filter((type) => type === 'jump')).toHaveLength(1);
    steps(game, 40);
    expect(types().filter((type) => type === 'jump')).toHaveLength(1);
    expect(game.player.vy).toBeLessThanOrEqual(0.85);
  });

  test('a fall into a gap costs a heart and brings her back to the start', () => {
    const { game, events } = newGame();
    game.player.x = 25 * TILE;
    game.player.y = 10 * TILE;
    steps(game, 60);
    expect(events).toContainEqual({ type: 'fell', out: false });
    expect(game.hearts).toBe(2);
    expect(game.player.y).toBeLessThan(FALL_Y);
    expect(game.safe).toBeGreaterThan(0);
  });

  test('a fall with the last heart ends the try', () => {
    const { game, types } = newGame();
    game.hearts = 1;
    game.player.x = 25 * TILE;
    steps(game, 60);
    expect(game.state).toBe('over');
    expect(types()).toEqual(expect.arrayContaining(['fell', 'over']));
  });

  test('a mushroom bounces her high', () => {
    const { game, types } = newGame({ world: 2 });
    Object.assign(game.player, { x: 16 * TILE, y: 7 * TILE, vy: 2 });
    steps(game, 10);
    expect(types()).toContain('bounce');
  });

  test('a platform carries her', () => {
    const { game } = newGame({ world: 1 });
    const car = game.platforms[0];
    if (!car) throw new Error('No platform');
    steps(game, 60);
    Object.assign(game.player, { x: car.x + 8, y: car.y - 15, vy: 0 });
    game.step();
    expect(game.player.platform).toBe(car);
    const x = game.player.x;
    steps(game, 30);
    expect(game.player.x).toBeGreaterThan(x);
  });
});

describe('the decisions', () => {
  test('touching a safe message accepts it: nectar, no harm', () => {
    const { game, events } = newGame();
    const creature = onlyCreature(game, 40, { flag: false });
    touchFromSide(game, creature);
    expect(events).toContainEqual(expect.objectContaining({ type: 'decided', decision: 'acceptedSafe' }));
    expect(game).toMatchObject({ accepted: 1, nectar: 3, hearts: 3 });
    expect(creature).toMatchObject({ state: 'gone', exit: 'happy' });
  });

  test('landing on a red flag blocks it, and she bounces off', () => {
    const { game, events } = newGame();
    const creature = onlyCreature(game, 40, { flag: true });
    landOn(game, creature);
    expect(events).toContainEqual(expect.objectContaining({ type: 'decided', decision: 'blockedFlag' }));
    expect(game).toMatchObject({ blocked: 1, hearts: 3 });
    expect(game.player.vy).toBeLessThan(0);
    expect(game.right).toHaveLength(1);
  });

  test('landing on a safe message, or touching a red flag, is a mistake that costs a heart', () => {
    for (const [flag, act, decision] of [
      [false, landOn, 'blockedSafe'],
      [true, touchFromSide, 'acceptedFlag'],
    ] as const) {
      const { game, types } = newGame();
      act(game, onlyCreature(game, 40, { flag }));
      expect(game.mistakes).toEqual([expect.objectContaining({ world: 0, decision })]);
      expect(game.hearts).toBe(2);
      expect(types()).toContain('hurt');
    }
  });

  test('after a hit she is safe for a moment', () => {
    const { game } = newGame();
    touchFromSide(game, onlyCreature(game, 40, { flag: true }));
    touchFromSide(game, onlyCreature(game, 60, { flag: true }));
    expect(game.hearts).toBe(2);
  });

  test('a hit with the last heart ends the try a moment later', () => {
    const { game } = newGame();
    game.hearts = 1;
    touchFromSide(game, onlyCreature(game, 40, { flag: true }));
    expect(game.state).toBe('play');
    steps(game, 40);
    expect(game.state).toBe('over');
  });

  test('the nearest creature near enough shows its message', () => {
    const { game } = newGame();
    const creature = onlyCreature(game, 20, {});
    standAt(game, 3);
    expect(game.nearestCreature()).toBeNull();
    standAt(game, 15);
    expect(game.nearestCreature()).toBe(creature);
  });
});

describe('along the way', () => {
  test('a drop is nectar, a jar a heart (one more than the level’s at most)', () => {
    const { game, types } = newGame();
    const [drop] = game.drops;
    const [jar, second] = game.jars;
    if (!drop || !jar || !second) throw new Error('No drop or jar');
    Object.assign(game.player, { x: drop.x - 4, y: drop.y - 6, vy: 0 });
    game.step();
    expect(game.nectar).toBe(1);
    for (const each of [jar, second]) {
      Object.assign(game.player, { x: each.x - 4, y: each.y - 4, vy: 0 });
      game.step();
    }
    expect(game.hearts).toBe(4);
    expect(types()).toEqual(expect.arrayContaining(['nectar', 'jar']));
  });

  test('the checkpoint moves where she comes back after a fall', () => {
    const { game, types } = newGame();
    standAt(game, 105);
    game.step();
    expect(game.checkpoint.on).toBe(true);
    expect(game.respawn.x).toBe(104 * TILE);
    expect(types().filter((type) => type === 'checkpoint')).toHaveLength(1);
  });

  test('the hive stays closed until seven decisions, and says so now and then', () => {
    const { game, events } = newGame();
    standAt(game, 204);
    steps(game, 100);
    expect(game.player.x).toBeLessThan(game.goal);
    expect(events.filter((event) => event.type === 'hiveClosed')).toEqual([
      { type: 'hiveClosed', needed: 7, done: 0 },
    ]);
  });

  test('after seven decisions, the hive finishes the world with its numbers', () => {
    const { game, events } = newGame();
    for (const creature of game.creatures.slice(0, 7)) creature.state = 'gone';
    game.nectar = 4;
    standAt(game, 204);
    game.step();
    expect(game.state).toBe('clear');
    expect(events.at(-1)).toEqual({
      type: 'cleared',
      result: { world: 0, nectar: 4, correct: 0, total: 11 },
    });
    expect(game.nectarTotal).toBe(4);
  });
});

describe('the boss', () => {
  const bossGame = () => {
    const made = newGame({ world: 3 });
    const { boss } = made.game;
    if (!boss) throw new Error('No boss');
    return { ...made, boss };
  };

  test('rains creatures that fall in, then wait', () => {
    const { game, types } = bossGame();
    standAt(game, 3);
    steps(game, 150);
    expect(types()).toContain('bossCreature');
    expect(game.creatures).toHaveLength(1);
    expect(game.creatures[0]?.falling).toBe(true);
    steps(game, 100);
    expect(game.creatures[0]?.falling).toBe(false);
  });

  test('a right decision weakens it and sends it a light; a wrong one feeds it', () => {
    const { game, boss, types } = bossGame();
    landOn(game, onlyBossCreature(game, { flag: true }));
    expect(boss.hp).toBe(BOSS_HP - 1);
    expect(boss.orbs).toHaveLength(1);
    steps(game, ORB_STEPS);
    expect(types()).toContain('orbLanded');
    game.safe = 0;
    touchFromSide(game, onlyBossCreature(game, { flag: true }));
    expect(boss.hp).toBe(BOSS_HP);
    expect(types()).toContain('bossStronger');
  });

  test('its second phase gives the jars back, and throws lightning where QueenB is', () => {
    const { game, boss, events } = bossGame();
    boss.hp = 7;
    for (const jar of game.jars) jar.got = true;
    standAt(game, 10);
    landOn(game, onlyBossCreature(game, { flag: true }));
    expect(events).toContainEqual({ type: 'bossPhase', phase: 2 });
    expect(game.jars.every((jar) => !jar.got)).toBe(true);
    standAt(game, 10);
    steps(game, 260 + ZAP_STRIKE);
    expect(events.map((event) => event.type)).toEqual(expect.arrayContaining(['zapWarning', 'zap']));
  });

  test('beaten, its creatures leave happy, and the world ends a moment later', () => {
    const { game, boss, events } = bossGame();
    boss.hp = 1;
    const creature = onlyBossCreature(game, { flag: false });
    touchFromSide(game, creature);
    expect(events).toContainEqual({ type: 'bossDefeated' });
    expect(boss.defeated).toBeGreaterThan(0);
    steps(game, 160);
    expect(game.state).toBe('clear');
    expect(events.at(-1)).toEqual({ type: 'cleared', result: { world: 3, nectar: 3, correct: 1, total: 1 } });
  });

  /** A creature of the boss, landed, on the roof at column 12 */
  function onlyBossCreature(game: KingdomGame, message: Partial<KingdomMessage>): Creature {
    const creature: Creature = {
      kind: 'lady',
      message: { from: 'מישהו', text: 'הודעה', why: 'כי', flag: false, ...message },
      x: 12 * TILE,
      y: 11 * TILE - 12,
      base: 0,
      row: 11,
      x0: 8 * TILE,
      x1: 16 * TILE,
      dir: 1,
      w: 16,
      h: 12,
      state: 'live',
      age: 0,
      speed: 0.34,
      talking: false,
      falling: false,
      fallSpeed: 0,
      landY: 0,
      landBase: 0,
    };
    game.creatures = [creature];
    return creature;
  }
});
