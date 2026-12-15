import type { StoredUnit } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { timeMachine } from '../../../content/he/time-machine.ts';
import { TEMPLATE_STAGES } from '../../../test/student-api.ts';
import { planFor } from './levels.ts';
import { isSign, signsOf } from './time-machine.ts';

/* Only what the plan reads: whether the unit is rich, and its s3 */
const richUnit = { id: 'stranger', rich: true } as unknown as StoredUnit;
const templateUnit = { id: 'bully', s3: TEMPLATE_STAGES.s3 } as unknown as StoredUnit;
const bare = (s3: object) => ({ id: 'x', s3 }) as unknown as StoredUnit;

test('a rich unit plays the content as it is', () => {
  const plan = planFor(richUnit, timeMachine);
  expect(plan.levels).toBe(timeMachine.levels);
  expect(plan.story).toMatchObject({ plea: timeMachine.plea, afterReplay: timeMachine.afterReplay });
  expect(plan.lesson).toBe(timeMachine.end.key);
});

test('a unit in the template plays its own signs among the ordinary messages', () => {
  const plan = planFor(templateUnit, timeMachine);
  expect(plan.levels.map((level) => level.type)).toEqual(['dm', 'group', 'notify']);
  expect(signsOf(plan.levels).map((sign) => sign.label)).toEqual(['בקשת תמונה', 'פגישה', 'קישור']);
});

test('each sign is on the screen it asks for, and without one the third goes to the notifications', () => {
  const [chat, group, alerts] = planFor(templateUnit, timeMachine).levels;
  expect(chat?.msgs.filter(isSign).map((sign) => sign.label)).toEqual(['בקשת תמונה']);
  expect(group?.msgs.filter(isSign).map((sign) => sign.label)).toEqual(['פגישה']);
  expect(alerts?.msgs.filter(isSign).map((sign) => sign.label)).toEqual(['קישור']);
});

test('the ordinary messages are around them, and a tricky message comes before a sign', () => {
  const [chat] = planFor(templateUnit, timeMachine).levels;
  const texts = chat?.msgs.map((message) => message.t) ?? [];
  const { before, after } = timeMachine.otherUnits.chat;
  expect(texts.slice(0, before.length)).toEqual(before);
  expect(texts.slice(-after.length)).toEqual(after);
  const tricky = texts.indexOf('מה שלומך?');
  expect(tricky).toBe(before.length);
  expect(texts[tricky + 1]).toBe('שלחי תמונה שלך');
  expect(chat?.msgs[tricky]).toMatchObject({ d: 1, dwhy: 'שאלה רגילה' });
});

test('the unit names the chat; the group and the sender come from the content when it does not', () => {
  const plan = planFor(templateUnit, timeMachine);
  expect(plan.levels[0]?.name).toBe('אורי');
  expect(plan.levels[1]?.name).toBe(timeMachine.otherUnits.groupName);
  const sign = signsOf(plan.levels)[0];
  expect(sign?.from).toBe(timeMachine.otherUnits.defaults.from);
});

test('the unit’s own story and lesson win, and the content fills in what is missing', () => {
  const plan = planFor(templateUnit, timeMachine);
  expect(plan.story.plea).toBe('עזרי לי עם בריונים');
  expect(plan.story.thanks).toBe('תודה על העזרה');
  expect(plan.story.afterReplay).toBe(timeMachine.otherUnits.story.afterReplay);
  expect(plan.story.alerts).toEqual(timeMachine.otherUnits.story.alerts);
  expect(plan.lesson).toBe('שיעור על סימני אזהרה');
  expect(planFor(bare({ warnings: TEMPLATE_STAGES.s3.warnings }), timeMachine).lesson).toBe(
    timeMachine.otherUnits.lesson,
  );
});

test('the signs are numbered in the order the unit has them', () => {
  const names = signsOf(planFor(templateUnit, timeMachine).levels).map((sign) => sign.f);
  expect(names).toEqual(['f0', 'f1', 'f2']);
});
