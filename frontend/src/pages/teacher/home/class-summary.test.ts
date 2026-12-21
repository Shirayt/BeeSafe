import type { StageNumber } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { summarize, todayInJerusalem, type Student } from './class-summary.ts';

const TODAY = '2026-12-21';

const student = (stages: StageNumber[], lastVisit: string | null = null): Student => ({
  stages,
  done: stages.length === 4,
  lastVisit,
});

test('an empty class has no average and only zeros', () => {
  expect(summarize([], TODAY)).toEqual({
    total: 0,
    average: null,
    finished: 0,
    inProgress: 0,
    notStarted: 0,
    distribution: [0, 0, 0, 0, 0],
    perGame: { 1: 0, 2: 0, 3: 0, 4: 0 },
    visits: { today: 0, lastWeek: 0, awayOrNever: 0 },
  });
});

test('one student in progress', () => {
  const summary = summarize([student([1, 3], TODAY)], TODAY);
  expect(summary).toMatchObject({
    total: 1,
    average: 50,
    finished: 0,
    inProgress: 1,
    notStarted: 0,
    distribution: [0, 0, 1, 0, 0],
    perGame: { 1: 1, 2: 0, 3: 1, 4: 0 },
  });
});

test('everyone finished', () => {
  const summary = summarize([student([1, 2, 3, 4]), student([4, 3, 2, 1])], TODAY);
  expect(summary).toMatchObject({
    average: 100,
    finished: 2,
    inProgress: 0,
    notStarted: 0,
    distribution: [0, 0, 0, 0, 2],
    perGame: { 1: 2, 2: 2, 3: 2, 4: 2 },
  });
});

test('nobody started', () => {
  const summary = summarize([student([]), student([]), student([])], TODAY);
  expect(summary).toMatchObject({
    average: 0,
    finished: 0,
    inProgress: 0,
    notStarted: 3,
    distribution: [3, 0, 0, 0, 0],
    perGame: { 1: 0, 2: 0, 3: 0, 4: 0 },
  });
});

test('a mixed class: the groups, the distribution, each game and the rounded average', () => {
  const summary = summarize(
    [student([]), student([2]), student([1, 2]), student([1, 2, 4]), student([1, 2, 3, 4]), student([2, 3])],
    TODAY,
  );
  expect(summary.total).toBe(6);
  expect(summary.finished).toBe(1);
  expect(summary.inProgress).toBe(4);
  expect(summary.notStarted).toBe(1);
  expect(summary.distribution).toEqual([1, 1, 2, 1, 1]);
  expect(summary.perGame).toEqual({ 1: 3, 2: 5, 3: 2, 4: 2 });
  /* 12 stages of 24 */
  expect(summary.average).toBe(50);
  expect(summarize([student([1]), student([]), student([])], TODAY).average).toBe(8);
});

test('visits: today, the last seven days with today, older, never, and a day after today', () => {
  const summary = summarize(
    [
      student([], '2026-12-21'),
      student([], '2026-12-15'),
      student([], '2026-12-14'),
      student([], null),
      student([], '2026-12-25'),
      student([], '2026-12-18'),
    ],
    TODAY,
  );
  expect(summary.visits).toEqual({ today: 2, lastWeek: 2, awayOrNever: 2 });
});

test('the week crosses the end of a month and a year', () => {
  const visits = (lastVisit: string, today: string) => summarize([student([], lastVisit)], today).visits;
  expect(visits('2026-12-26', '2027-01-01')).toEqual({ today: 0, lastWeek: 1, awayOrNever: 0 });
  expect(visits('2026-12-25', '2027-01-01')).toEqual({ today: 0, lastWeek: 0, awayOrNever: 1 });
});

test('todayInJerusalem is the day in Jerusalem: 23:30 UTC is already the next day there', () => {
  expect(todayInJerusalem(new Date('2026-12-20T23:30:00Z'))).toBe('2026-12-21');
  expect(todayInJerusalem(new Date('2026-12-20T21:30:00Z'))).toBe('2026-12-20');
  /* Summer time: UTC+3 */
  expect(todayInJerusalem(new Date('2026-07-01T21:30:00Z'))).toBe('2026-07-02');
});
