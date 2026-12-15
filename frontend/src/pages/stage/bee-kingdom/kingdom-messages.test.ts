import { describe, expect, test } from 'vitest';
import { beeKingdom } from '../../../content/he/bee-kingdom.ts';
import type { KingdomMessage } from '../../../content/types.ts';
import { shuffle } from '../../../lib/shuffle.ts';
import { READY_UNITS } from '../../../test/student-api.ts';
import { forLevel, kingdomPlanFor, pickWorldMessages } from './kingdom-messages.ts';

const unitNamed = (id: string) => {
  const view = READY_UNITS.find((each) => each.unit.id === id);
  if (!view) throw new Error(`No unit ${id}`);
  return view.unit;
};
const inOrder = <T>(list: readonly T[]) => [...list];

describe('a rich unit', () => {
  const plan = kingdomPlanFor(unitNamed('stranger'), beeKingdom);

  test('plays each world’s messages, and the boss those of every world', () => {
    expect(plan.messagesOf(0)).toBe(beeKingdom.worlds[0].messages);
    expect(plan.messagesOf(1)).toBe(beeKingdom.worlds[1].messages);
    expect(plan.messagesOf(3)).toHaveLength(
      beeKingdom.worlds.reduce((sum, world) => sum + world.messages.length, 0),
    );
  });

  test('has the content’s openings and lesson', () => {
    expect(plan.introOf(1)).toBe(beeKingdom.worlds[1].intro);
    expect(plan).toMatchObject({ lesson: beeKingdom.end.key, ownMessages: false, ownLesson: false });
  });
});

describe('a unit in the template', () => {
  const plan = kingdomPlanFor(unitNamed('bully'), beeKingdom);

  test('plays its own messages in every world', () => {
    expect(plan.messagesOf(0)).toHaveLength(6);
    expect(plan.messagesOf(2)).toBe(plan.messagesOf(0));
    expect(plan.messagesOf(3)).toBe(plan.messagesOf(0));
    expect(plan.ownMessages).toBe(true);
  });

  test('without an account that pretends, its city has another opening; the other worlds keep theirs', () => {
    expect(plan.introOf(1)).toBe(beeKingdom.otherUnits.cityIntro);
    expect(plan.introOf(0)).toBe(beeKingdom.worlds[0].intro);
  });

  test('its realFrom is shown as who is really behind the account, and the city keeps its opening', () => {
    const unit = unitNamed('bully');
    if (unit.rich) throw new Error('bully is in the template');
    const [first] = unit.s2.messages;
    if (!first) throw new Error('bully has no messages');
    const pretending = kingdomPlanFor(
      { ...unit, s2: { ...unit.s2, messages: [{ ...first, realFrom: 'חשבון חדש' }, ...unit.s2.messages] } },
      beeKingdom,
    );
    expect(pretending.messagesOf(0)[0]).toMatchObject({ realSender: 'חשבון חדש' });
    expect(pretending.messagesOf(0)[0]).not.toHaveProperty('realFrom');
    expect(pretending.introOf(1)).toBe(beeKingdom.worlds[1].intro);
  });

  test('without a lesson of its own, the content’s', () => {
    expect(plan).toMatchObject({ lesson: beeKingdom.end.key, ownLesson: false });
  });
});

describe('a world’s messages', () => {
  const garden = beeKingdom.worlds[0].messages;

  test('the basic level leaves out the grey cases', () => {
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
