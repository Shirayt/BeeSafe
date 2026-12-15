import { expect, test } from 'vitest';
import { dashboard } from '../../../content/he/dashboard.ts';
import {
  activeCount,
  activityByDay,
  averageProgress,
  daysBetween,
  demoClass,
  DUE,
  finishedCount,
  funnel,
  hiddenSigns,
  levelOf,
  needPush,
  shownSigns,
  statusOf,
  TODAY,
} from './demo-class.ts';

const students = demoClass(dashboard.students);
const student = (index: number) => {
  const found = students[index];
  if (!found) throw new Error(`no student ${String(index)}`);
  return found;
};

test('the class is the old page’s: the same dice give the same stages, days and XP', () => {
  /* [stages done, days since last visit, XP, in the middle of the next stage], made by the old page's own code */
  const old = [
    [3, 2, 484, 1],
    [1, 1, 173, 1],
    [5, 2, 796, 0],
    [1, 3, 173, 1],
    [3, 0, 506, 1],
    [0, 12, 0, 0],
    [1, 0, 208, 1],
    [0, null, 0, 0],
    [5, 0, 796, 0],
    [3, 2, 491, 1],
    [1, 3, 179, 1],
    [3, 1, 486, 1],
    [4, 1, 634, 1],
    [0, 11, 0, 0],
    [5, 1, 789, 0],
    [3, 1, 510, 1],
    [3, 0, 488, 1],
    [2, 0, 346, 1],
    [3, 2, 518, 1],
    [2, 1, 347, 1],
    [4, 1, 637, 1],
    [1, 0, 175, 1],
    [1, 3, 208, 1],
    [5, 3, 809, 0],
    [3, 2, 480, 1],
    [2, 3, 345, 1],
    [3, 2, 490, 1],
    [0, null, 0, 0],
    [0, null, 0, 0],
  ];
  expect(students.map((s) => [s.done, s.last, s.xp, s.inProgress ? 1 : 0])).toEqual(old);
});

test('the class is the same on every call', () => {
  expect(demoClass(dashboard.students)).toEqual(students);
});

test('a student finished each stage two days before the next, the last one on her last day', () => {
  const [first] = students;
  expect(first?.dates.map((date) => daysBetween(date, TODAY))).toEqual([6, 4, 2]);
  expect(students[27]?.dates).toEqual([]);
});

test('the status: finished, never started, stuck after five days, or on the way', () => {
  expect(statusOf(student(2))).toBe('done');
  expect(statusOf(student(7))).toBe('none');
  expect(statusOf(student(5))).toBe('stuck');
  expect(statusOf(student(0))).toBe('go');
  expect(needPush(students).map((s) => s.id)).toEqual([5, 7, 13, 27, 28]);
});

test('the numbers of the strip', () => {
  expect(averageProgress(students)).toBe(Math.round((67 / (29 * 5)) * 100));
  expect(finishedCount(students)).toBe(4);
  expect(activeCount(students)).toBe(students.filter((s) => s.last !== null && s.last < 7).length);
  expect(activeCount(students)).toBeGreaterThan(0);
  expect(daysBetween(TODAY, DUE)).toBe(15);
});

test('the funnel counts who got through each stage, and marks the step that lost the most', () => {
  expect(funnel(students)).toEqual({ counts: [24, 18, 15, 6, 4], weakest: 3 });
});

test('the activity of the last 14 days is the old page’s', () => {
  expect(activityByDay(students)).toEqual([10, 17, 12, 15, 7, 9, 8, 8, 9, 6, 1, 2, 2, 1]);
});

test('a sign is shown with numbers only after five students, the weakest first', () => {
  expect(shownSigns(dashboard.signs).map((sign) => sign.name)).toEqual([
    'התחזות',
    'שעות הלילה',
    'לחץ חברתי',
    'בקשת מידע אישי',
    'פיתוי ומתנות',
    'מעבר לאפליקציה אחרת',
    'בקשת סודיות',
  ]);
  expect(hiddenSigns(dashboard.signs).map((sign) => sign.name)).toEqual(['גרימת אשמה']);
});

test('a sign under half is low, under three quarters is middling', () => {
  expect([49, 50, 74, 75].map(levelOf)).toEqual(['low', 'mid', 'mid', 'ok']);
});
