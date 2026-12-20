import { expect, test } from 'vitest';
import { parseStageNumber } from './stage-pages.ts';

test('a stage number in a path is 1 to 4, written plainly', () => {
  expect(parseStageNumber('1')).toBe(1);
  expect(parseStageNumber('4')).toBe(4);
  for (const value of ['0', '5', '6', '01', '1.0', ' 1', 'one', '', undefined])
    expect(parseStageNumber(value)).toBeNull();
});
