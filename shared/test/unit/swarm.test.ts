import { describe, expect, test } from 'vitest';
import { problemsOfSwarm } from '../../src/unit/validate-v5.ts';
import { LIMITS_V5, type Swarm } from '../../src/unit/unit-v5.ts';

const actions = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ text: `a${String(i)}`, why: 'w' }));
const swarm = (extra: Partial<Swarm> = {}): Swarm => ({
  friend: 'Maya',
  scenario: 'What happened?',
  helpful: actions(LIMITS_V5.helpful.min),
  harmful: actions(LIMITS_V5.harmful.min),
  ...extra,
});
const problems = (value: unknown) => problemsOfSwarm(value).map(({ path, code }) => `${path} ${code}`);

describe('the Swarm of a unit', () => {
  test('the least a stage can be is valid, and each gender and its own lesson are allowed', () => {
    expect(problems(swarm())).toEqual([]);
    expect(problems(swarm({ friendGender: 'male', lesson: 'Remember' }))).toEqual([]);
    expect(problems(swarm({ friendGender: 'female' }))).toEqual([]);
  });

  test('too few actions is refused, not filled up', () => {
    expect(problems(swarm({ helpful: actions(LIMITS_V5.helpful.min - 1) }))).toEqual(['s4.helpful too-few']);
    expect(problems(swarm({ harmful: [] }))).toEqual(['s4.harmful too-few']);
  });

  test('an action too long for its bubble, a gender that is not one of two, and a stray field are refused', () => {
    const long = swarm();
    long.helpful[0] = { text: 'x'.repeat(LIMITS_V5.actionLength + 1), why: 'w' };
    expect(problems(long)).toEqual(['s4.helpful.0.text too-long']);
    expect(problems({ ...swarm(), friendGender: 'other' })).toEqual(['s4.friendGender not-allowed']);
    expect(problems({ ...swarm(), color: 'red' })).toEqual(['s4.color unknown-field']);
  });

  test('a missing friend or scenario, and something that is not a Swarm', () => {
    expect(problems({ ...swarm(), friend: undefined })).toEqual(['s4.friend missing-text']);
    expect(problems(null)).toEqual(['s4 missing-part']);
  });
});
