import { expect, test } from 'vitest';
import { LessonLimits } from '../../src/services/lesson-limits.ts';

const START = new Date('2026-12-23T10:00:00.000Z').getTime();
const DAY = 24 * 60 * 60 * 1000;

function setUp() {
  let time = START;
  const limits = new LessonLimits(() => new Date(time));
  return {
    limits,
    at: (ms: number) => {
      time = START + ms;
    },
  };
}
const busy = expect.objectContaining({ status: 429, code: 'lesson_busy' }) as Error;
const limited = expect.objectContaining({ status: 429, code: 'lesson_rate_limited' }) as Error;

test('request 21 in 24 hours is refused, and allowed when the first one is 24 hours old', () => {
  const { limits, at } = setUp();
  for (let i = 0; i < 20; i++) {
    at(i * 1000);
    limits.acquire('a')();
  }
  at(DAY - 1);
  expect(() => limits.acquire('a')).toThrow(limited);
  /* Another teacher has her own count */
  limits.acquire('b')();
  at(DAY);
  limits.acquire('a')();
  /* The window slides: only one request had left it */
  expect(() => limits.acquire('a')).toThrow(limited);
});

test('a teacher has one request at a time, and a refused one does not count', () => {
  const { limits } = setUp();
  for (let i = 0; i < 19; i++) limits.acquire('a')();
  const release = limits.acquire('a');
  for (let i = 0; i < 5; i++) expect(() => limits.acquire('a')).toThrow(busy);
  release();
  expect(() => limits.acquire('a')).toThrow(limited);

  const other = setUp().limits;
  const first = other.acquire('a');
  for (let i = 0; i < 30; i++) expect(() => other.acquire('a')).toThrow(busy);
  first();
  other.acquire('a')();
});

test('the server has four requests at a time', () => {
  const { limits } = setUp();
  const releases = ['a', 'b', 'c', 'd'].map((id) => limits.acquire(id));
  expect(() => limits.acquire('e')).toThrow(busy);
  releases[0]?.();
  limits.acquire('e')();
});
