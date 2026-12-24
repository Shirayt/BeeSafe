import { describe, expect, test } from 'vitest';
import type { Squad } from '../../../content/types.ts';
import {
  bloomsOpen,
  collectXp,
  HONEY_POP_SECONDS,
  HONEY_RANGE,
  HONEY_SLIDE_SECONDS,
  jarsFor,
  resultOf,
  RULES,
  SwarmGame,
  TOP,
  type Bubble,
  type DealtAction,
  type GameRules,
  type SwarmEvent,
} from './swarm-game.ts';

const FRAME = 1 / 60;
const action = (text: string) => ({ text, why: `why ${text}` });
const SQUAD: Squad = {
  friend: 'מאיה',
  scenario: 'מה קרה',
  helpful: ['a', 'b', 'c', 'd', 'e', 'f'].map(action),
  harmful: ['x', 'y', 'z', 'w'].map(action),
};

interface GameOptions {
  random?: () => number;
  reducedMotion?: boolean;
  /** Changes to the game's rules */
  rules?: Partial<GameRules>;
}

/** A game on a 1000 × 700 arena; each letter 8 px wide; chance from `random` */
function newGame({ random = () => 0.42, reducedMotion = false, rules }: GameOptions = {}) {
  const events: SwarmEvent[] = [];
  const game = new SwarmGame(
    SQUAD,
    { ...RULES, ...rules },
    {
      random,
      measure: (text) => text.length * 8,
      reducedMotion: () => reducedMotion,
      onEvent: (event) => events.push(event),
    },
  );
  game.resize(1000, 700);
  return { game, events, types: () => events.map((event) => event.type) };
}

/** Plays `seconds` of frames */
function play(game: SwarmGame, seconds: number) {
  for (let t = 0; t < seconds; t += FRAME) game.step(FRAME);
}

/** A bubble placed on purpose, old enough to be touched, not moving */
function bubbleAt(game: SwarmGame, x: number, y: number, good: boolean, item: DealtAction): Bubble {
  const bubble: Bubble = {
    ...game.layout(item.text),
    item,
    good,
    x,
    y,
    vx: 0,
    vy: 0,
    age: 5,
    ph: 0,
    st: 'live',
    pt: 0,
  };
  game.bubbles.push(bubble);
  return bubble;
}
const helpful = (i: number): DealtAction => ({ ...action(SQUAD.helpful[i]?.text ?? ''), i });
const harmful = (i: number): DealtAction => ({ ...action(SQUAD.harmful[i]?.text ?? ''), i });

describe('the start', () => {
  test('the rules: 80 seconds of slow bubbles, one in four harmful', () => {
    expect(RULES).toMatchObject({ seconds: 80, harmfulShare: 0.25, life: 22, drift: 14 });
  });

  test('QueenB starts on the right of the arena, and nothing moves before "fly!"', () => {
    const { game } = newGame();
    expect(game.q).toMatchObject({ x: 700, y: 315 });
    expect(game.state).toBe('ready');
    play(game, 2);
    expect(game.t).toBe(0);
    expect(game.bubbles).toHaveLength(0);
    game.go();
    play(game, 1);
    expect(game.t).toBeGreaterThan(0.9);
  });

  test('the helpful actions are dealt in a random order', () => {
    let n = 0;
    const { game } = newGame({ random: () => [0.9, 0.1, 0.5, 0.7, 0.3][n++ % 5] ?? 0 });
    expect(game.deck.map((dealt) => dealt.text).sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    expect(game.deck.map((dealt) => dealt.text)).not.toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });
});

describe('the bubbles', () => {
  test('appear after a moment, away from QueenB, and never more than the arena holds', () => {
    let n = 0;
    const { game } = newGame({ random: () => (((n++ * 0.37) % 1) + 1) % 1 });
    game.go();
    play(game, 0.3);
    expect(game.bubbles).toHaveLength(0);
    play(game, 20);
    const live = game.bubbles.filter((b) => b.st === 'live');
    expect(live.length).toBeGreaterThan(0);
    expect(live.length).toBeLessThanOrEqual(5);
  });

  test('a new bubble is placed far from QueenB and inside the arena', () => {
    const { game } = newGame({ random: () => 0.1 });
    game.go();
    play(game, 0.5);
    const [bubble] = game.bubbles;
    if (!bubble) throw new Error('No bubble');
    expect(Math.hypot(bubble.x - game.q.x, bubble.y - game.q.y)).toBeGreaterThan(170);
    expect(bubble.y - bubble.h / 2).toBeGreaterThanOrEqual(TOP);
  });

  test('a long text wraps to two lines at most, the second cut with …', () => {
    const { game } = newGame();
    const layout = game.layout('מילה '.repeat(30).trim());
    expect(layout.lines).toHaveLength(2);
    expect(layout.lines[1]).toMatch(/…$/);
    expect(game.layout('קצר').lines).toEqual(['קצר']);
  });

  test('a helpful bubble missed until its time is over goes back into the deck', () => {
    const { game } = newGame();
    game.go();
    game.deck = [];
    const bubble = bubbleAt(game, 100, 100, true, helpful(0));
    bubble.age = RULES.life - 0.01;
    play(game, 0.1);
    expect(bubble).toMatchObject({ st: 'pop', fade: true });
    expect(game.deck).toEqual([helpful(0)]);
  });
});

describe('the harmful actions', () => {
  /** Only harmful bubbles, which come and go quickly */
  const ONLY_HARMFUL: Partial<GameRules> = { harmfulShare: 1, gap: 0.2, life: 1.5 };
  const COUNT = SQUAD.harmful.length;
  const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

  /** Chance that is the same on every run (a linear congruential generator) */
  function seeded(seed: number) {
    let state = seed;
    return () => {
      state = (state * 1664525 + 1013904223) % 2 ** 32;
      return state / 2 ** 32;
    };
  }
  /** The harmful actions in the order they appear in a game of `seconds` */
  function dealt(seed: number, seconds = 20) {
    const { game } = newGame({ random: seeded(seed), rules: ONLY_HARMFUL });
    game.go();
    const seen = new Set<Bubble>();
    let twice = false;
    for (let t = 0; t < seconds; t += FRAME) {
      game.step(FRAME);
      for (const bubble of game.bubbles) seen.add(bubble);
      const shown = game.bubbles.map((bubble) => bubble.item.i);
      twice ||= new Set(shown).size < shown.length;
    }
    return { order: [...seen].map((bubble) => bubble.item.i), twice };
  }

  test.each(SEEDS)('all appear once before any comes again (chance %i)', (seed) => {
    const { order } = dealt(seed);
    expect(order.length).toBeGreaterThan(COUNT);
    expect(new Set(order.slice(0, COUNT)).size).toBe(COUNT);
  });

  test.each(SEEDS)('none comes twice in a row, or twice on the screen (chance %i)', (seed) => {
    const { order, twice } = dealt(seed);
    expect(order.filter((i, at) => i === order[at - 1])).toEqual([]);
    expect(twice).toBe(false);
  });

  test('one with no free spot goes to the back of its deck, and does not hold up the others', () => {
    const { game } = newGame({ rules: ONLY_HARMFUL });
    game.go();
    const wall = bubbleAt(game, 500, 350, true, helpful(0));
    Object.assign(wall, { w: 5000, h: 5000, age: 0 });
    game.harmfulDeck = [0, 1, 2, 3].map(harmful);
    play(game, 0.45);
    expect(game.bubbles).toEqual([wall]);
    expect(game.harmfulDeck).toEqual([1, 2, 3, 0].map(harmful));
  });

  test('one still fading is not dealt again yet', () => {
    const { game } = newGame({ rules: ONLY_HARMFUL });
    game.go();
    Object.assign(bubbleAt(game, 100, 100, false, harmful(0)), { st: 'pop', honey: true });
    game.harmfulDeck = [harmful(0), harmful(1)];
    play(game, 0.45);
    expect(game.bubbles.map((bubble) => bubble.item.i)).toEqual([0, 1]);
    expect(game.harmfulDeck).toEqual([harmful(0)]);
  });

  test('when only those on the screen are left in the deck, the next round joins it', () => {
    const { game } = newGame({ rules: { ...ONLY_HARMFUL, life: 20 } });
    game.go();
    bubbleAt(game, 100, 100, false, harmful(0));
    game.harmfulDeck = [harmful(0)];
    play(game, 0.45);
    expect(game.bubbles).toHaveLength(2);
    expect(game.bubbles[1]?.item.i).not.toBe(0);
    expect(game.harmfulDeck[0]).toEqual(harmful(0));
  });
});

describe('touching a bubble', () => {
  test('a helpful one: two bees join, and it is collected', () => {
    const { game, events } = newGame();
    game.go();
    bubbleAt(game, game.q.x, game.q.y, true, helpful(2));
    game.step(FRAME);
    expect(game.bees).toHaveLength(2);
    expect(game.got).toEqual([helpful(2)]);
    expect(events).toContainEqual({ type: 'collected', action: helpful(2), count: 1 });
  });

  test('not while it is new: it cannot be touched in its first moment', () => {
    const { game } = newGame();
    game.go();
    const bubble = bubbleAt(game, game.q.x, game.q.y, true, helpful(0));
    bubble.age = 0;
    game.step(FRAME);
    expect(game.got).toEqual([]);
  });

  test('a harmful one: two bees fly away, and it is to avoid (once)', () => {
    const { game, events } = newGame();
    game.go();
    for (let i = 0; i < 3; i++) game.addBee(game.q.x, game.q.y);
    bubbleAt(game, game.q.x, game.q.y, false, harmful(1));
    game.step(FRAME);
    bubbleAt(game, game.q.x, game.q.y, false, harmful(1));
    game.step(FRAME);
    expect(game.bees).toHaveLength(0);
    expect(game.gone).toHaveLength(3);
    expect(game.avoid).toEqual([harmful(1)]);
    expect(events.filter((event) => event.type === 'touchedHarmful')).toEqual([
      { type: 'touchedHarmful', action: harmful(1), lost: 2 },
      { type: 'touchedHarmful', action: harmful(1), lost: 1 },
    ]);
  });
});

describe('the honey', () => {
  test('with no bubble near, it says so', () => {
    const { game, types } = newGame();
    game.go();
    game.shootHoney();
    expect(types()).toEqual(['noBubble']);
  });

  test('flies to the nearest harmful bubble in range, and marks it when it lands', () => {
    const { game, events } = newGame();
    game.go();
    const bubble = bubbleAt(game, game.q.x - HONEY_RANGE / 2 - 60, game.q.y, false, harmful(0));
    game.shootHoney();
    expect(game.shots).toHaveLength(1);
    expect(events).toEqual([{ type: 'honeyShot' }]);
    play(game, 0.5);
    expect(bubble).toMatchObject({ st: 'pop', honey: true });
    expect(events).toContainEqual({ type: 'honeyLanded', action: harmful(0), right: true });
  });

  test('its splash is only for show: from the hit, QueenB passes through the statement, and it goes at the end', () => {
    const { game, events } = newGame({ reducedMotion: true });
    game.go();
    const bubble = bubbleAt(game, game.q.x - 120, game.q.y, false, harmful(0));
    game.shootHoney();
    bubble.x = game.q.x;
    play(game, HONEY_POP_SECONDS - 0.1);
    expect(game.bubbles).toContain(bubble);
    expect(events.filter((event) => event.type === 'touchedHarmful')).toEqual([]);
    expect(game.avoid).toEqual([]);
    play(game, 0.2);
    expect(game.bubbles).not.toContain(bubble);
  });

  test('on a helpful bubble it says that it helps, and the bubble stays', () => {
    const { game, events } = newGame({ reducedMotion: true });
    game.go();
    const bubble = bubbleAt(game, game.q.x - 120, game.q.y, true, helpful(0));
    game.shootHoney();
    /* With less motion it does not fly: it counts at once */
    expect(events).toEqual([{ type: 'honeyLanded', action: helpful(0), right: false }]);
    expect(bubble.st).toBe('live');
  });

  test('it slides off a helpful bubble, which can be collected all along', () => {
    const { game, types } = newGame({ reducedMotion: true });
    game.go();
    const bubble = bubbleAt(game, game.q.x - 120, game.q.y, true, helpful(0));
    game.shootHoney();
    expect(bubble.slide).toBe(0);
    play(game, HONEY_SLIDE_SECONDS / 2);
    expect(bubble.slide).toBeGreaterThan(0);
    play(game, HONEY_SLIDE_SECONDS);
    expect(bubble.slide).toBeUndefined();
    game.shootHoney();
    bubble.x = game.q.x;
    play(game, FRAME);
    expect(types()).toContain('collected');
  });

  test('one shot at a time: the next waits .4 seconds', () => {
    const { game, types } = newGame();
    game.go();
    game.shootHoney();
    game.shootHoney();
    play(game, 0.45);
    game.shootHoney();
    expect(types().filter((type) => type === 'noBubble')).toHaveLength(2);
  });
});

describe('pause', () => {
  test('stops the time and lets go of the keys; resume goes on', () => {
    const { game } = newGame();
    game.go();
    game.press('L', true);
    play(game, 0.5);
    const x = game.q.x;
    expect(x).toBeLessThan(700);
    expect(game.pause()).toBe(true);
    play(game, 1);
    expect(game.t).toBeCloseTo(0.5, 1);
    game.resume();
    play(game, 0.5);
    /* She flies on to the last target, then stops: the key was let go */
    const stopped = game.q.x;
    play(game, 0.5);
    expect(game.q.x).toBe(stopped);
  });

  test('a pause before "fly!" does nothing', () => {
    const { game } = newGame();
    expect(game.pause()).toBe(false);
    expect(game.state).toBe('ready');
  });
});

describe('the friend', () => {
  test('appears when the time is over: the bubbles fade and the HUD changes', () => {
    const { game, types } = newGame({ random: () => 0.99 });
    game.go();
    play(game, RULES.seconds + 0.1);
    expect(game.phase).toBe('friend');
    expect(types()).toContain('friendAppears');
    expect(game.bubbles.every((b) => b.st === 'pop')).toBe(true);
    expect(game.f).not.toBeNull();
  });

  test('appears early when every helpful action is collected', () => {
    const { game } = newGame();
    game.go();
    game.deck = [];
    bubbleAt(game, game.q.x, game.q.y, true, helpful(0));
    game.step(FRAME);
    expect(game.phase).toBe('friend');
  });

  test('QueenB flies to her, the swarm circles her, and the game ends with the result', () => {
    const { game, events } = newGame();
    game.go();
    game.deck = [];
    bubbleAt(game, game.q.x, game.q.y, true, helpful(0));
    game.step(FRAME);
    const friend = game.f;
    if (!friend) throw new Error('No friend');
    game.pointAt({ x: friend.x, y: friend.y });
    play(game, 3);
    expect(events).toContainEqual({ type: 'arrived', bees: 2 });
    play(game, 4);
    expect(game.state).toBe('over');
    expect(events.at(-1)).toEqual({
      type: 'finished',
      result: resultOf(2, [helpful(0)], [], SQUAD.helpful.length),
    });
  });
});

describe('XP and jars', () => {
  test('collecting is worth 80 shared over the helpful actions', () => {
    expect(collectXp(3, 6)).toBe(40);
    expect(collectXp(6, 6)).toBe(80);
  });

  test('jars by the share of the largest swarm', () => {
    expect(jarsFor(11, 12)).toBe(3);
    expect(jarsFor(9, 12)).toBe(2);
    expect(jarsFor(8, 12)).toBe(1);
  });

  test('the most XP is 185: everything collected, the whole swarm, three jars', () => {
    const got = SQUAD.helpful.map((each, i) => ({ ...each, i }));
    expect(resultOf(12, got, [], 6)).toMatchObject({ jars: 3, maxSwarm: 12, xp: 185 });
    expect(resultOf(0, [], [], 6)).toMatchObject({ jars: 1, xp: 30 });
  });

  test('a flower opens for each fifth of the helpful actions collected', () => {
    expect(bloomsOpen(0, 6)).toBe(0);
    expect(bloomsOpen(1, 6)).toBe(1);
    expect(bloomsOpen(6, 6)).toBe(5);
  });
});
