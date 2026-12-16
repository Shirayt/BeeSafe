import { expect, test } from 'vitest';
import { deepFreeze, isRecord } from '../src/records.ts';

test('isRecord is true only for a plain object', () => {
  expect(isRecord({})).toBe(true);
  for (const value of [null, undefined, [], 'x', 3]) expect(isRecord(value)).toBe(false);
});

test('deepFreeze freezes every object and list inside the value, and returns it', () => {
  const value = { list: [{ name: 'a' }], inner: { n: 1 } };
  expect(deepFreeze(value)).toBe(value);
  for (const part of [value, value.list, value.list[0], value.inner])
    expect(Object.isFrozen(part)).toBe(true);
  expect(deepFreeze('x')).toBe('x');
});
