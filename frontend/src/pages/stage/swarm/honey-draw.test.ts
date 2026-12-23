import { describe, expect, test } from 'vitest';
import { splashEdge, statementAlpha } from './honey-draw.ts';
import { HONEY_POP_SECONDS, type Bubble } from './swarm-game.ts';

/** A statement the honey hit `pt` seconds ago */
const hitBubble = (pt: number, ph = 1): Bubble => ({
  item: { text: 'x', why: 'why x', i: 0 },
  good: false,
  honey: true,
  lines: ['x'],
  fs: 16,
  w: 200,
  h: 40,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  age: 5,
  ph,
  st: 'pop',
  pt,
});
const right = (b: Bubble) => Math.max(...splashEdge(b, false).map((p) => p.x));
const lowest = (b: Bubble) => Math.max(...splashEdge(b, false).map((p) => p.y));

describe('the edge of the splash', () => {
  test('spreads from the middle until it covers the statement', () => {
    expect(right(hitBubble(0))).toBeLessThan(70);
    expect(right(hitBubble(0.25))).toBeGreaterThanOrEqual(100);
  });

  test('drips lower as time passes', () => {
    expect(lowest(hitBubble(0.6))).toBeGreaterThan(lowest(hitBubble(0.3)));
  });

  test('is the same on every drawing of one moment, and different from one statement to another', () => {
    expect(splashEdge(hitBubble(0.3), false)).toEqual(splashEdge(hitBubble(0.3), false));
    expect(splashEdge(hitBubble(0.3, 2), false)).not.toEqual(splashEdge(hitBubble(0.3), false));
  });

  test('does not move with reduced motion', () => {
    expect(splashEdge(hitBubble(0), true)).toEqual(splashEdge(hitBubble(0.4), true));
  });
});

test('the statement is whole when the honey hits it, and gone before its time ends', () => {
  expect(statementAlpha(0)).toBe(1);
  expect(statementAlpha(HONEY_POP_SECONDS)).toBe(0);
});
