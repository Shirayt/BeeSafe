import { describe, expect, test } from 'vitest';
import type { Squad } from '../../../content/types.ts';
import {
  bloomsOpen,
  collectXp,
  HONEY_RANGE,
  jarsFor,
  LEVELS,
  resultOf,
  SwarmGame,
  TOP,
  type Bubble,
  type DealtAction,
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
  level?: keyof typeof LEVELS;
  reducedMotion?: boolean;
}

/** A game on a 1000 × 700 arena; each letter 8 px wide; chance from `random` */
function newGame({ random = () => 0.42, level = 'easy', reducedMotion = false }: GameOptions = {}) {
  const events: SwarmEvent[] = [];
  const game = new SwarmGame(SQUAD, LEVELS[level], {
    random,
    measure: (text) => text.length * 8,
    reducedMotion: () => reducedMotion,
    onEvent: (event) => events.push(event),
  });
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
  test('the levels: the challenging one is shorter and faster, with more harmful bubbles that go sooner', () => {
    expect(LEVELS.easy).toMatchObject({ seconds: 80, harmfulShare: 0.25, life: 22, drift: 14 });
    expect(LEVELS.hard).toMatchObject({ seconds: 60, harmfulShare: 0.4, life: 10, drift: 28 });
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
    bubble.age = LEVELS.easy.life - 0.01;
    play(game, 0.1);
    expect(bubble).toMatchObject({ st: 'pop', fade: true });
    expect(game.deck).toEqual([helpful(0)]);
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

  test('on a helpful bubble it says that it helps, and the bubble stays', () => {
    const { game, events } = newGame({ reducedMotion: true });
    game.go();
    const bubble = bubbleAt(game, game.q.x - 120, game.q.y, true, helpful(0));
    game.shootHoney();
    /* With less motion it does not fly: it counts at once */
    expect(events).toEqual([{ type: 'honeyLanded', action: helpful(0), right: false }]);
    expect(bubble.st).toBe('live');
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
    const { game, types } = newGame({ level: 'hard', random: () => 0.99 });
    game.go();
    play(game, LEVELS.hard.seconds + 0.1);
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
