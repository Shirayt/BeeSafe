import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { throwConfetti } from './confetti.ts';

const reducedMotion = (reduce: boolean) => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce') }));
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('throws the pieces over the page and takes them away when they have fallen', () => {
  reducedMotion(false);
  throwConfetti({ count: 5 });
  expect(document.querySelectorAll('body > i.confetti')).toHaveLength(5);
  vi.advanceTimersByTime(4500);
  expect(document.querySelectorAll('.confetti')).toHaveLength(0);
});

test('throws none when the player asked for less motion', () => {
  reducedMotion(true);
  throwConfetti();
  expect(document.querySelectorAll('.confetti')).toHaveLength(0);
});
