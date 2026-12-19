import { kingdomPools, LIMITS_V5, type BeeKingdom, type SortMessage } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { beeKingdom as hebrew } from '../../../content/he/bee-kingdom.ts';
import { beeKingdom as arabic } from '../../../content/ar/bee-kingdom.ts';
import type { KingdomMessage } from '../../../content/types.ts';
import { shuffle } from '../../../lib/shuffle.ts';
import { beeKingdomOf } from '../../../test/bee-kingdoms.ts';
import { READY_UNITS } from '../../../test/student-api.ts';
import { forLevel, kingdomOf, kingdomPlanFor, pickWorldMessages } from './kingdom-messages.ts';

const inOrder = <T>(list: readonly T[]) => [...list];
const unitNamed = (id: string) => {
  const view = READY_UNITS.find((each) => each.unit.id === id);
  if (!view) throw new Error(`No unit ${id}`);
  return view;
};

describe('a unit with a pool for each world (the stranger)', () => {
  const s2 = beeKingdomOf('stranger', 'he');
  const plan = kingdomPlanFor(s2, hebrew);

  test('plays each world’s messages, and the boss those of the three worlds', () => {
    const [garden, city, night] = (s2.worlds ?? []).map(({ messages }) => messages ?? []);
    expect(plan.messagesOf(0)).toHaveLength(garden?.length ?? -1);
    expect(plan.messagesOf(1).map(({ text }) => text)).toEqual(city?.map(({ text }) => text));
    expect(plan.messagesOf(2)).toHaveLength(night?.length ?? -1);
    expect(plan.messagesOf(3)).toEqual([...plan.messagesOf(0), ...plan.messagesOf(1), ...plan.messagesOf(2)]);
    /* The boss rains the very messages of the worlds */
    expect(plan.messagesOf(3)[0]).toBe(plan.messagesOf(0)[0]);
  });

  test('has the unit’s own openings, under the game’s titles, and the unit’s lesson', () => {
    const openings = Object.fromEntries((s2.worlds ?? []).map(({ world, opening }) => [world, opening]));
    expect(plan.introOf(0)).toEqual({ title: hebrew.worlds[0].intro.title, text: openings.garden });
    expect(plan.introOf(1)).toEqual({ title: hebrew.worlds[1].intro.title, text: openings.city });
    expect(plan.introOf(3).text).toBe(openings.boss);
    expect(plan).toMatchObject({ lesson: s2.lesson, ownLesson: true });
  });

  test('its openings and lesson are the ones it had in the game’s own content', () => {
    for (const [i, world] of hebrew.worlds.entries())
      expect(plan.introOf(i as 0 | 1 | 2 | 3)).toEqual(world.intro);
    expect(plan.lesson).toBe(hebrew.end.key);
  });

  test('is the same in Arabic: the same shape, and the texts of its language', () => {
    const inArabic = kingdomPlanFor(beeKingdomOf('stranger', 'ar'), arabic);
    for (const world of [0, 1, 2, 3] as const) {
      expect(inArabic.messagesOf(world).map(({ flag, hardOnly }) => [flag, hardOnly])).toEqual(
        plan.messagesOf(world).map(({ flag, hardOnly }) => [flag, hardOnly]),
      );
    }
    expect(inArabic.introOf(1)).toEqual(arabic.worlds[1].intro);
    expect(inArabic.lesson).toBe(arabic.end.key);
  });

  test('presents who is really behind an account as `realSender`, for the lens', () => {
    const pretending = plan.messagesOf(1).filter((message) => message.realSender);
    expect(pretending.length).toBeGreaterThan(0);
    for (const message of pretending) expect(message).not.toHaveProperty('realFrom');
  });
});

describe('a unit with one pool for every world (another topic)', () => {
  const s2 = beeKingdomOf('missing-package', 'he');
  const plan = kingdomPlanFor(s2, hebrew);

  test('plays the pool in every world, as one list', () => {
    expect(plan.messagesOf(0)).toHaveLength(s2.messages?.length ?? -1);
    expect(plan.messagesOf(2)).toBe(plan.messagesOf(0));
    expect(plan.messagesOf(3)).toBe(plan.messagesOf(0));
  });

  test('has an opening only where it wrote one, and its own lesson', () => {
    expect(plan.introOf(0)).toBe(hebrew.worlds[0].intro);
    expect(plan.introOf(1).text).toBe(s2.worlds?.find(({ world }) => world === 'city')?.opening);
    expect(plan).toMatchObject({ lesson: s2.lesson, ownLesson: true });
  });
});

describe('a unit with only a common pool, the least a unit can bring', () => {
  const pool = (n: number): SortMessage[] =>
    Array.from({ length: n }, (_, i) => ({
      from: `מישהו ${String(i)}`,
      text: `הודעה ${String(i)}`,
      flag: i % 2 === 0,
      why: 'כי',
      ...(i % 2 === 0 && { sign: 'סימן' }),
    }));
  const plan = kingdomPlanFor({ messages: pool(8) }, hebrew);

  test('plays it everywhere, the game’s own openings and the content’s lesson', () => {
    expect(plan.messagesOf(0)).toHaveLength(8);
    expect(plan.messagesOf(3)).toBe(plan.messagesOf(0));
    expect(plan.introOf(0)).toBe(hebrew.worlds[0].intro);
    expect(plan).toMatchObject({ lesson: hebrew.end.key, ownLesson: false });
  });

  test('without an account that pretends, its city has another opening; the other worlds keep theirs', () => {
    expect(plan.introOf(1)).toBe(hebrew.cityIntro);
    expect(plan.introOf(2)).toBe(hebrew.worlds[2].intro);
  });

  test('with one that pretends in the city’s pool, the city keeps its own opening', () => {
    const messages = pool(8).map((message, i) => (i === 0 ? { ...message, realFrom: 'חשבון חדש' } : message));
    expect(kingdomPlanFor({ messages }, hebrew).introOf(1)).toBe(hebrew.worlds[1].intro);
    /* A pretender in a pool the city does not play does not change it */
    const elsewhere: BeeKingdom = { messages: pool(8), worlds: [{ world: 'garden', messages }] };
    expect(kingdomPlanFor(elsewhere, hebrew).introOf(1)).toBe(hebrew.cityIntro);
  });

  test('plays only the first 20 messages of a pool', () => {
    const long = kingdomPlanFor({ messages: pool(30) }, hebrew);
    expect(long.messagesOf(0)).toHaveLength(LIMITS_V5.messages.use);
  });
});

describe('where a unit’s Bee Kingdom comes from', () => {
  test('the one beside the unit, or else the unit’s own s2', () => {
    const beside = beeKingdomOf('stranger', 'he');
    expect(kingdomOf(unitNamed('stranger').unit, beside)).toBe(beside);
    const bully = unitNamed('bully').unit;
    if (!('s2' in bully)) throw new Error('bully has its own s2');
    expect(kingdomOf(bully)).toBe(bully.s2);
  });

  test('a unit with neither has no stage 2 to play', () => {
    expect(() => kingdomOf(unitNamed('stranger').unit)).toThrow(/no Bee Kingdom/);
  });
});

describe('a world’s messages', () => {
  const plan = kingdomPlanFor(beeKingdomOf('stranger', 'he'), hebrew);
  const garden = plan.messagesOf(0);

  test('the basic level leaves out the grey cases', () => {
    expect(garden.some((message) => message.hardOnly)).toBe(true);
    expect(forLevel(garden, 'easy').some((message) => message.hardOnly)).toBe(false);
    expect(forLevel(garden, 'hard')).toHaveLength(garden.length);
  });

  test('at most 5 safe and 6 red flags, as many as the places', () => {
    const picked = pickWorldMessages(garden, 'hard', 11, inOrder);
    expect(picked.filter((message) => !message.flag)).toHaveLength(5);
    expect(picked.filter((message) => message.flag)).toHaveLength(6);
    expect(pickWorldMessages(garden, 'hard', 4, inOrder)).toHaveLength(4);
  });

  test('are shuffled by the chance given', () => {
    const random = () => 0.42;
    const picked = pickWorldMessages(garden, 'easy', 11, (list) => shuffle(list, random));
    const again = pickWorldMessages(garden, 'easy', 11, (list) => shuffle(list, random));
    expect(picked).toEqual(again);
    expect(picked.map((m: KingdomMessage) => m.text)).not.toEqual(
      pickWorldMessages(garden, 'easy', 11, inOrder).map((m) => m.text),
    );
  });
});

describe('every ready-made unit, in both languages, can fill every world at both levels', () => {
  const places = 11;
  test.each(['stranger', 'missing-package'])('%s', (unitId) => {
    for (const [lang, content] of [
      ['he', hebrew],
      ['ar', arabic],
    ] as const) {
      const s2 = beeKingdomOf(unitId, lang);
      const plan = kingdomPlanFor(s2, content);
      const pools = kingdomPools(s2);
      for (const world of [0, 1, 2] as const) {
        expect(plan.messagesOf(world)).toHaveLength(Object.values(pools)[world]?.length ?? -1);
        for (const level of ['easy', 'hard'] as const) {
          const picked = pickWorldMessages(plan.messagesOf(world), level, places, inOrder);
          expect(
            picked.filter((message) => message.flag).length,
            `${unitId}/${lang}/${String(world)}/${level}`,
          ).toBeGreaterThanOrEqual(3);
          expect(picked.filter((message) => !message.flag).length).toBeGreaterThanOrEqual(3);
          expect(picked.length).toBeGreaterThanOrEqual(7);
          if (level === 'easy') expect(picked.some((message) => message.hardOnly)).toBe(false);
        }
      }
      for (const level of ['easy', 'hard'] as const)
        expect(forLevel(plan.messagesOf(3), level).length).toBeGreaterThan(0);
    }
  });
});
