import { LIMITS_V5, type Swarm } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { swarm as arabic } from '../../../content/ar/swarm.ts';
import { swarm as hebrew } from '../../../content/he/swarm.ts';
import arabicUnits from '../../../../../backend/legacy/data/ar/units.json';
import hebrewUnits from '../../../../../backend/legacy/data/he/units.json';
import { swarmOfReady } from '../../../test/swarms.ts';
import { squadFor, withFriend } from './squad.ts';

const action = (n: number) => ({ text: `action ${String(n)}`, why: `why ${String(n)}` });
const actions = (count: number) => Array.from({ length: count }, (_, i) => action(i + 1));
const swarmWith = (fields: Partial<Swarm> = {}): Swarm => ({
  friend: 'יואב',
  scenario: 'מה קרה',
  helpful: actions(6),
  harmful: actions(4),
  ...fields,
});

describe('squadFor', () => {
  test('plays the unit’s friend, scenario and actions as they are', () => {
    const plan = squadFor(swarmWith(), hebrew);
    expect(plan.squad).toEqual({
      friend: 'יואב',
      scenario: 'מה קרה',
      helpful: actions(6),
      harmful: actions(4),
    });
  });

  test('without a gender, the texts that address the friend as neither, and the content’s lesson', () => {
    const plan = squadFor(swarmWith(), hebrew);
    expect(plan.howToPlay).toBe(hebrew.friendTexts.neutral.howToPlay);
    expect(plan.reachFriend).toBe(hebrew.friendTexts.neutral.reachFriend);
    expect(plan).toMatchObject({ lesson: hebrew.lesson, ownLesson: false });
  });

  test.each(['female', 'male'] as const)(
    'a %s friend gets the texts written for her or him, in each language',
    (gender) => {
      for (const content of [hebrew, arabic]) {
        const plan = squadFor(swarmWith({ friendGender: gender }), content);
        expect(plan.howToPlay).toBe(content.friendTexts[gender].howToPlay);
        expect(plan.reachFriend).toBe(content.friendTexts[gender].reachFriend);
      }
      expect(hebrew.friendTexts.female.reachFriend).not.toEqual(hebrew.friendTexts.male.reachFriend);
      expect(arabic.friendTexts.female.reachFriend).not.toEqual(arabic.friendTexts.male.reachFriend);
    },
  );

  test('the unit’s own lesson replaces the content’s', () => {
    expect(squadFor(swarmWith({ lesson: 'שיעור' }), hebrew)).toMatchObject({
      lesson: 'שיעור',
      ownLesson: true,
    });
  });

  test('plays the first 10 helpful and the first 8 harmful actions', () => {
    const plan = squadFor(swarmWith({ helpful: actions(14), harmful: actions(12) }), hebrew);
    expect(plan.squad.helpful).toEqual(actions(LIMITS_V5.helpful.use));
    expect(plan.squad.harmful).toEqual(actions(LIMITS_V5.harmful.use));
  });

  test('never fills a Swarm up with actions that are not the unit’s', () => {
    const plan = squadFor(swarmWith({ helpful: actions(2), harmful: actions(1) }), hebrew);
    expect(plan.squad.helpful).toHaveLength(2);
    expect(plan.squad.harmful).toHaveLength(1);
  });

  test('has the same two parts and line for each gender and language, with the friend’s name where it was', () => {
    for (const content of [hebrew, arabic])
      for (const texts of Object.values(content.friendTexts)) {
        expect(texts.howToPlay).toHaveLength(2);
        expect(texts.howToPlay[0].text).toContain('{friend}');
        expect(texts.howToPlay[1].title).toContain('{friend}');
      }
  });
});

describe('the Swarm of a ready-made unit', () => {
  test.each([
    ['stranger', 'female'],
    ['missing-package', 'male'],
  ] as const)('%s has its friend’s gender, and plays in Hebrew and in Arabic', (unitId, gender) => {
    for (const [lang, content] of [
      ['he', hebrew],
      ['ar', arabic],
    ] as const) {
      const plan = squadFor(swarmOfReady(unitId, lang), content);
      expect(swarmOfReady(unitId, lang).friendGender).toBe(gender);
      expect(plan.howToPlay).toBe(content.friendTexts[gender].howToPlay);
      expect(plan.ownLesson).toBe(true);
      expect(plan.squad.helpful.length).toBeGreaterThanOrEqual(LIMITS_V5.helpful.min);
      expect(plan.squad.harmful.length).toBeGreaterThanOrEqual(LIMITS_V5.harmful.min);
    }
  });

  test('Noa’s actions are the ones her unit’s own s4 has, in each language', () => {
    for (const [lang, units] of [
      ['he', hebrewUnits],
      ['ar', arabicUnits],
    ] as const) {
      const own = (units.find(({ id }) => id === 'stranger') as { s4: Swarm }).s4;
      expect(swarmOfReady('stranger', lang)).toMatchObject({
        friend: own.friend,
        scenario: own.scenario,
        helpful: own.helpful,
        harmful: own.harmful,
      });
    }
  });
});

test('withFriend puts the friend’s name in every {friend}', () => {
  expect(withFriend('{friend} ו{friend}', 'מאיה')).toBe('מאיה ומאיה');
});
