import { describe, expect, test } from 'vitest';
import { TruthLens } from './truth-lens.ts';

const WIDTH = 1000;
const HEIGHT = 600;

/** `count` frames of a lens in play, by day */
function frames(lens: TruthLens, count: number, night = false, bee: { x: number; y: number } | null = null) {
  for (let i = 0; i < count; i++) lens.frame(WIDTH, HEIGHT, night, bee);
}

describe('the truth lens', () => {
  test('opens at the start of a world, sweeps across the screen, and stops right of the middle', () => {
    const lens = new TruthLens();
    lens.start();
    frames(lens, 1);
    expect(lens.x).toBeCloseTo(WIDTH * 0.1, -1);
    expect(lens.y).toBe(HEIGHT * 0.55);
    frames(lens, 60);
    expect(lens.x).toBeGreaterThan(WIDTH * 0.4);
    frames(lens, 60);
    expect(lens).toMatchObject({ x: WIDTH * 0.62, y: HEIGHT * 0.5 });
  });

  test('grows to a fifth of the screen’s shorter side, and closes when turned off', () => {
    const lens = new TruthLens();
    lens.start();
    expect(lens.shown).toBe(false);
    frames(lens, 120);
    expect(lens.r).toBeCloseTo(HEIGHT * 0.2, 0);
    expect(lens.shown).toBe(true);
    lens.toggle();
    frames(lens, 120);
    expect(lens.shown).toBe(false);
  });

  test('stays where the pointer put it, even in the sweep', () => {
    const lens = new TruthLens();
    lens.start();
    frames(lens, 10);
    lens.pointAt({ x: 123, y: 45 });
    frames(lens, 200);
    expect(lens).toMatchObject({ x: 123, y: 45 });
  });

  test('at night, until moved, it follows QueenB, a little above her, and is larger', () => {
    const lens = new TruthLens();
    lens.start();
    frames(lens, 200, true, { x: 300, y: 330 });
    expect(lens.x).toBeCloseTo(300, 0);
    expect(lens.y).toBeCloseTo(300, 0);
    expect(lens.r).toBeCloseTo(HEIGHT * 0.2 * 1.15, 0);
  });

  test('reads a box that its circle, a little smaller, touches', () => {
    const lens = new TruthLens();
    lens.pointAt({ x: 100, y: 100 });
    frames(lens, 200);
    const near = { left: 100 + lens.r * 0.85, top: 90, right: 400, bottom: 110 };
    const far = { left: 100 + lens.r * 0.95, top: 90, right: 400, bottom: 110 };
    expect(lens.reads(near)).toBe(true);
    expect(lens.reads(far)).toBe(false);
    lens.close();
    expect(lens.reads(near)).toBe(false);
  });
});
