import { expect, test } from 'vitest';
import { finishedWorlds, isWorldOpen, lastOpenWorld } from './world-progress.ts';

test('the worlds finished are read from the saved value; anything else is none', () => {
  expect(finishedWorlds(2)).toBe(2);
  expect(finishedWorlds('3')).toBe(3);
  expect(finishedWorlds(9)).toBe(4);
  for (const nothing of [undefined, null, 'no', -1, { worlds: 2 }]) expect(finishedWorlds(nothing)).toBe(0);
});

test('a world opens when the one before it is finished, or when every stage is open', () => {
  expect([0, 1, 2, 3].map((world) => isWorldOpen(world, 1, false))).toEqual([true, true, false, false]);
  expect([0, 1, 2, 3].map((world) => isWorldOpen(world, 0, true))).toEqual([true, true, true, true]);
  expect(isWorldOpen(4, 4, true)).toBe(false);
});

test('the map opens on the last open world', () => {
  expect(lastOpenWorld(0, false)).toBe(0);
  expect(lastOpenWorld(2, false)).toBe(2);
  expect(lastOpenWorld(0, true)).toBe(3);
});
