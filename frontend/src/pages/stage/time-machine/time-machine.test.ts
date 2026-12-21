import { timeMachineOf } from '../../../test/time-machines.ts';
import { timeMachine } from '../../../content/he/time-machine.ts';
import { buildTimeMachinePlan } from './levels.ts';
import { expect, test } from 'vitest';
import type { PlainMessage, WarningMessage } from '../../../content/types.ts';
import {
  clockOf,
  colorOf,
  isSign,
  judgeStop,
  LATE_MS,
  resultOf,
  signsOf,
  starsFor,
  summaryByDay,
} from './time-machine.ts';

const sign: WarningMessage = { t: 'איפה את?', f: 'location', label: 'מיקום', why: 'כי', me: 'לא' };
const normal: PlainMessage = { t: 'היי' };
const none = new Set<string>();

test('the content has three screens, in the order they are played, and signs on them', () => {
  expect(
    buildTimeMachinePlan(timeMachineOf('stranger', 'he'), timeMachine).levels.map((level) => level.type),
  ).toEqual(['dm', 'group', 'notify']);
  expect(signsOf(buildTimeMachinePlan(timeMachineOf('stranger', 'he'), timeMachine).levels)).toHaveLength(13);
  /* A sign's name is how it is told apart from the others: no two are the same */
  const names = signsOf(buildTimeMachinePlan(timeMachineOf('stranger', 'he'), timeMachine).levels).map(
    (each) => each.f,
  );
  expect(new Set(names).size).toBe(names.length);
});

test('a message with an f is a sign, and a message that sounds suspicious is not', () => {
  expect(isSign(sign)).toBe(true);
  expect(isSign(normal)).toBe(false);
  expect(isSign({ t: 'מחמאה', d: 1, dwhy: 'בסדר' })).toBe(false);
});

test('a stop catches the sign on the screen, once', () => {
  expect(judgeStop({ current: sign, late: null, caught: none, now: 0 })).toEqual({ kind: 'caught', sign });
  expect(judgeStop({ current: sign, late: null, caught: new Set(['location']), now: 0 }).kind).toBe(
    'nothing',
  );
});

test('a stop just after a sign left the screen still catches it, but not after LATE_MS', () => {
  const late = { msg: sign, leftAt: 1000 };
  expect(judgeStop({ current: normal, late, caught: none, now: 1000 + LATE_MS - 1 }).kind).toBe('caught');
  expect(judgeStop({ current: normal, late, caught: none, now: 1000 + LATE_MS }).kind).toBe('normal');
  expect(judgeStop({ current: null, late, caught: none, now: 1000 + LATE_MS - 1 }).kind).toBe('caught');
});

test('a stop on a normal message is a wrong stop, and a stop on an empty screen is nothing', () => {
  expect(judgeStop({ current: normal, late: null, caught: none, now: 0 })).toEqual({
    kind: 'normal',
    msg: normal,
  });
  expect(judgeStop({ current: null, late: null, caught: none, now: 0 }).kind).toBe('nothing');
});

test('3 stars for almost every sign, 2 for half, 1 below', () => {
  expect(starsFor(13, 13, 0)).toBe(3);
  expect(starsFor(12, 13, 0)).toBe(3);
  expect(starsFor(11, 13, 0)).toBe(2);
  expect(starsFor(7, 13, 0)).toBe(2);
  expect(starsFor(6, 13, 0)).toBe(1);
  expect(starsFor(0, 0, 0)).toBe(3);
});

test('wrong stops take a little off, never more than a quarter', () => {
  expect(starsFor(13, 13, 2)).toBe(3);
  expect(starsFor(13, 13, 6)).toBe(2);
  expect(starsFor(13, 13, 1000)).toBe(2);
});

test('the result: 15 XP for each sign and 10 for each star', () => {
  expect(resultOf(13, 13, 0)).toEqual({ stars: 3, xp: 225, caught: 13, total: 13, wrongStops: 0 });
  expect(resultOf(0, 13, 40)).toEqual({ stars: 1, xp: 10, caught: 0, total: 13, wrongStops: 40 });
});

test('the summary counts the signs caught on each screen, and names them', () => {
  const first = signsOf(buildTimeMachinePlan(timeMachineOf('stranger', 'he'), timeMachine).levels)[0];
  if (!first) throw new Error('no sign');
  const days = summaryByDay(
    buildTimeMachinePlan(timeMachineOf('stranger', 'he'), timeMachine).levels,
    new Set([first.f]),
  );
  expect(days.map((day) => day.caught)).toEqual([1, 0, 0]);
  expect(days.reduce((sum, day) => sum + day.total, 0)).toBe(13);
  expect(days[0]?.labels).toContain(first.label);
});

test('the clock is HH:MM, also past midnight and before it', () => {
  expect(clockOf(22 * 60 + 10)).toBe('22:10');
  expect(clockOf(24 * 60 + 5)).toBe('00:05');
  expect(clockOf(-10)).toBe('23:50');
});

test('a name always has the same colour', () => {
  expect(colorOf('Star_Gamer12')).toBe(colorOf('Star_Gamer12'));
  expect(colorOf('')).toMatch(/^#[0-9A-F]{6}$/);
});
