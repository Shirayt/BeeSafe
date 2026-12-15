import type { StoredUnit } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { swarm } from '../../../content/he/swarm.ts';
import { squadFor, withFriend } from './squad.ts';

const action = (n: number, why = `why ${String(n)}`) => ({ text: `action ${String(n)}`, why });
const actions = (count: number) => Array.from({ length: count }, (_, i) => action(i + 1));

/** A unit in the template with these s4 fields; the rest of the unit is not read */
const templateUnit = (s4: Record<string, unknown>) =>
  ({ id: 'kind', lang: 'he', s4: { friend: 'יואב', scenario: 'מה קרה', ...s4 } }) as unknown as StoredUnit;
const richUnit = (s4?: Record<string, unknown>) =>
  ({ id: 'stranger', lang: 'he', rich: true, ...(s4 && { s4 }) }) as unknown as StoredUnit;

describe('squadFor', () => {
  test('a unit in the template plays its own actions, with the texts for any friend and its own lesson', () => {
    const plan = squadFor(templateUnit({ helpful: actions(6), harmful: actions(4), lesson: 'שיעור' }), swarm);
    expect(plan.squad).toEqual({
      friend: 'יואב',
      scenario: 'מה קרה',
      helpful: actions(6),
      harmful: actions(4),
    });
    expect(plan.howToPlay).toBe(swarm.otherUnits.howToPlay);
    expect(plan.reachFriend).toBe(swarm.otherUnits.reachFriend);
    expect(plan).toMatchObject({ lesson: 'שיעור', ownActions: true, ownLesson: true, problems: [] });
  });

  test('without its own lesson, a unit in the template ends with the general one', () => {
    const plan = squadFor(templateUnit({ helpful: actions(6), harmful: actions(4) }), swarm);
    expect(plan).toMatchObject({ lesson: swarm.otherUnits.lesson, ownLesson: false });
  });

  test('the rich unit plays its s4 with the brief and lesson of the content', () => {
    const plan = squadFor(
      richUnit({ friend: 'מאיה', scenario: 'מה קרה', helpful: actions(7), harmful: actions(5) }),
      swarm,
    );
    expect(plan.squad.friend).toBe('מאיה');
    expect(plan.howToPlay).toBe(swarm.brief.howToPlay);
    expect(plan).toMatchObject({ lesson: swarm.end.key, ownActions: true, ownLesson: false });
  });

  test('a unit without s4 plays the general set, and says so', () => {
    const plan = squadFor(richUnit(), swarm);
    expect(plan.squad).toEqual(swarm.generalSquad);
    expect(plan.ownActions).toBe(false);
    expect(plan.problems).toEqual(['has no s4 content, using the general set']);
  });

  test('too few actions with a text: the general set', () => {
    const plan = squadFor(
      templateUnit({ helpful: [...actions(3), { text: '  ', why: 'x' }], harmful: actions(4) }),
      swarm,
    );
    expect(plan.squad.helpful).toEqual(swarm.generalSquad.helpful);
    expect(plan.squad.harmful).toEqual(swarm.generalSquad.harmful);
    expect(plan.problems).toEqual([
      'helpful[3] has no text, skipped',
      'needs at least 4 helpful and 3 harmful (has 3 / 4), using the general set',
    ]);
  });

  test('texts are tidied, cut at what a bubble holds, and given a general "why" when they have none', () => {
    const long = 'א'.repeat(45);
    const plan = squadFor(
      templateUnit({
        helpful: [{ text: '  לשאול   מה  שלומה ', why: '' }, { text: long, why: 'כי' }, ...actions(4)],
        harmful: actions(4),
      }),
      swarm,
    );
    expect(plan.squad.helpful[0]).toEqual({ text: 'לשאול מה שלומה', why: swarm.defaultWhy.helpful });
    expect(plan.squad.helpful[1]?.text).toBe(`${'א'.repeat(39)}…`);
    expect(plan.problems).toEqual([
      'helpful[0] "לשאול מה שלומה" has no "why", using a general line',
      `helpful[1] "${long}" is 45 characters (aim for ~25): it wraps to 2 lines and is cut at 40`,
    ]);
  });

  test('at most 10 helpful and 8 harmful actions are played', () => {
    const plan = squadFor(templateUnit({ helpful: actions(12), harmful: actions(9) }), swarm);
    expect(plan.squad.helpful).toEqual(actions(10));
    expect(plan.squad.harmful).toEqual(actions(8));
    expect(plan.problems).toEqual([
      'more than 10 helpful items: using the first 10',
      'more than 8 harmful items: using the first 8',
    ]);
  });

  test('a missing friend or scenario comes from the general set', () => {
    const plan = squadFor(
      templateUnit({ friend: ' ', scenario: undefined, helpful: actions(6), harmful: actions(4) }),
      swarm,
    );
    expect(plan.squad).toMatchObject({
      friend: swarm.generalSquad.friend,
      scenario: swarm.generalSquad.scenario,
    });
    expect(plan.problems).toEqual(['"friend" is missing', '"scenario" is missing']);
  });
});

test('withFriend puts the friend’s name in every {friend}', () => {
  expect(withFriend('{friend} צריכה אותך, עופי אל {friend}', 'מאיה')).toBe('מאיה צריכה אותך, עופי אל מאיה');
});
