import { expect, test } from 'vitest';
import { dayNameOf } from './day-name.ts';

const other = (day: number) => `day ${String(day)}`;

test('day 1 is Sunday and day 7 is Saturday, in the language of the content', () => {
  expect(dayNameOf('he', 1, other)).toBe('יום ראשון');
  expect(dayNameOf('he', 7, other)).toBe('יום שבת');
  expect(dayNameOf('en', 2, other)).toBe('Monday');
});

test('the test language has Hebrew days, since its content is Hebrew underneath', () => {
  expect(dayNameOf('en-XA', 3, other)).toBe('יום שלישי');
});

test('a day outside the week is named by the caller', () => {
  expect(dayNameOf('he', 0, other)).toBe('day 0');
  expect(dayNameOf('he', 8, other)).toBe('day 8');
  expect(dayNameOf('he', 1.5, other)).toBe('day 1.5');
});
