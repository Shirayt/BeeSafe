import { expect, test } from 'vitest';
import { unit } from '../../test/fixtures.ts';
import { parseStageNumber, stagePageFor } from './stage-pages.ts';

test('a rich unit plays every stage on its own page; a template unit can play stage 1 on another', () => {
  const rich = unit({ id: 'stranger', rich: true });
  const feed = unit({ id: 'feed' });
  const other = unit({ id: 'u123' });
  expect(stagePageFor(1, rich)).toBe('phone-investigation');
  expect(stagePageFor(1, feed)).toBe('phone-feed');
  expect(stagePageFor(1, other)).toBe('phone-generic');
  for (const each of [rich, feed, other]) expect(stagePageFor(2, each)).toBe('bee-kingdom');
});

test('a stage number in a path is 1 to 4, written plainly', () => {
  expect(parseStageNumber('1')).toBe(1);
  expect(parseStageNumber('4')).toBe(4);
  for (const value of ['0', '5', '6', '01', '1.0', ' 1', 'one', '', undefined])
    expect(parseStageNumber(value)).toBeNull();
});
