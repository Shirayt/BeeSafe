import type { StageNumber } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { countByStatus, daysSince, statusOf, visibleRows, type Status } from './students-table.ts';

const TODAY = '2026-12-21';

const student = (name: string, stages: StageNumber[]) => ({ name, stages });
const names = (rows: { name: string }[]) => rows.map((row) => row.name);

const CLASS = [
  student('דנה', [1, 2, 3, 4]),
  student('אורי', []),
  student('Noa Levi', [1]),
  student('גיל', [1, 2, 3]),
  student('בר', [2, 3, 4, 1]),
  student('noa cohen', []),
];

test('the status is by the number of stages: none, 1–3, all four', () => {
  expect(statusOf([])).toBe('notStarted');
  expect(statusOf([2])).toBe('inProgress');
  expect(statusOf([1, 2, 3])).toBe('inProgress');
  expect(statusOf([1, 2, 3, 4])).toBe('finished');
});

test('days since the last visit: today, yesterday, days ago, a day after today, never', () => {
  expect(daysSince('2026-12-21', TODAY)).toBe(0);
  expect(daysSince('2026-12-20', TODAY)).toBe(1);
  expect(daysSince('2026-12-16', TODAY)).toBe(5);
  expect(daysSince('2026-12-25', TODAY)).toBe(0);
  expect(daysSince(null, TODAY)).toBeNull();
});

test('days since counts calendar days across a month, a year and the end of February', () => {
  expect(daysSince('2026-12-28', '2027-01-03')).toBe(6);
  expect(daysSince('2028-02-28', '2028-03-01')).toBe(2);
});

test('the rows come sorted by name in the language of the page, Hebrew letters before Latin', () => {
  expect(names(visibleRows(CLASS, { status: 'all', query: '' }, 'he'))).toEqual([
    'אורי',
    'בר',
    'גיל',
    'דנה',
    'noa cohen',
    'Noa Levi',
  ]);
});

test('each status keeps only its students', () => {
  const only = (status: Status) => names(visibleRows(CLASS, { status, query: '' }, 'he'));
  expect(only('finished')).toEqual(['בר', 'דנה']);
  expect(only('inProgress')).toEqual(['גיל', 'Noa Levi']);
  expect(only('notStarted')).toEqual(['אורי', 'noa cohen']);
});

test('the search is trimmed, ignores case, and finds a part of a name', () => {
  const found = names(visibleRows(CLASS, { status: 'all', query: '  NOA ' }, 'he'));
  expect(found).toEqual(['noa cohen', 'Noa Levi']);
  expect(names(visibleRows(CLASS, { status: 'all', query: 'ni' }, 'he'))).toEqual([]);
  expect(names(visibleRows(CLASS, { status: 'all', query: 'ר' }, 'he'))).toEqual(['אורי', 'בר']);
  expect(visibleRows(CLASS, { status: 'all', query: '   ' }, 'he')).toHaveLength(CLASS.length);
});

test('the filter and the search combine', () => {
  expect(names(visibleRows(CLASS, { status: 'notStarted', query: 'noa' }, 'he'))).toEqual(['noa cohen']);
  expect(names(visibleRows(CLASS, { status: 'finished', query: 'noa' }, 'he'))).toEqual([]);
});

test('the list given is not changed', () => {
  const before = names(CLASS);
  visibleRows(CLASS, { status: 'all', query: '' }, 'he');
  expect(names(CLASS)).toEqual(before);
});

test('the counts: everyone, and each status', () => {
  expect(countByStatus(CLASS)).toEqual({ all: 6, finished: 2, inProgress: 2, notStarted: 2 });
  expect(countByStatus([])).toEqual({ all: 0, finished: 0, inProgress: 0, notStarted: 0 });
});
