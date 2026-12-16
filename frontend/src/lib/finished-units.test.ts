import { STAGES } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { score } from '../test/student-api.ts';
import { finishedUnitCount, isUnitFinished } from './finished-units.ts';

const everyStage = (unitId: string, xp = 10) => STAGES.map(({ n }) => score(unitId, n, xp));

test('a unit is finished when every stage has a score, also one of 0 XP', () => {
  expect(isUnitFinished(everyStage('a', 0), 'a')).toBe(true);
  expect(isUnitFinished([], 'a')).toBe(false);
});

test('with any one stage missing it is not finished; the last stage alone is not enough', () => {
  for (const { n } of STAGES) {
    const without = everyStage('a').filter(({ stage }) => stage !== n);
    expect(isUnitFinished(without, 'a'), `without stage ${String(n)}`).toBe(false);
  }
  expect(isUnitFinished(everyStage('a').slice(-1), 'a')).toBe(false);
});

test('the stages of two units do not add up to a finished one, and each finished unit counts once', () => {
  const [first, ...rest] = everyStage('a');
  const mixed = [...(first ? [first] : []), ...rest.map((each) => ({ ...each, unitId: 'b' }))];
  expect(finishedUnitCount(mixed)).toBe(0);
  expect(finishedUnitCount([...everyStage('a'), ...everyStage('b'), score('c', 1, 10)])).toBe(2);
});
