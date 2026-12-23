import { expect, test } from 'vitest';
import { evaluateClassRules } from '../../src/insights/class-rules.ts';
import { CLASS_RULES_CASES } from './class-rules.fixtures.ts';

test.each(CLASS_RULES_CASES)('$name', ({ input, expected }) => {
  expect(evaluateClassRules(input)).toEqual(expected);
});

test('the input is not changed', () => {
  for (const { input } of CLASS_RULES_CASES) {
    const before = structuredClone(input);
    evaluateClassRules(input);
    expect(input).toEqual(before);
  }
});
