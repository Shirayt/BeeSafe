import { expect, test } from 'vitest';
import { FixedStep } from './fixed-step.ts';

test('the first frame only starts the count', () => {
  expect(new FixedStep().advance(5000)).toBe(0);
});

test('60 steps a second, whatever the frame rate', () => {
  for (const frameMs of [1000 / 60, 1000 / 144, 1000 / 30]) {
    const clock = new FixedStep();
    let steps = clock.advance(0);
    for (let now = frameMs; now <= 1000 + 1e-9; now += frameMs) steps += clock.advance(now);
    expect(steps, `${String(frameMs)} ms frames`).toBeGreaterThanOrEqual(59);
    expect(steps).toBeLessThanOrEqual(60);
  }
});

test('a long frame counts as 100 ms, so the game does not jump ahead', () => {
  const clock = new FixedStep();
  clock.advance(0);
  expect(clock.advance(10_000)).toBe(5);
});
