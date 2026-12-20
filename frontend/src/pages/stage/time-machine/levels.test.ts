import { timeMachine as oldHebrew } from '../../../../../backend/legacy/story/time-machine.he.ts';
import { timeMachine as oldArabic } from '../../../../../backend/legacy/story/time-machine.ar.ts';
import { timeMachineOf } from '../../../test/time-machines.ts';
import { timeMachine as arabic } from '../../../content/ar/time-machine.ts';
import type { TimeMachine } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { timeMachine } from '../../../content/he/time-machine.ts';
import { TEMPLATE_STAGES } from '../../../test/student-api.ts';
import { buildTimeMachinePlan } from './levels.ts';
import { isSign, signsOf } from './time-machine.ts';

const stage: TimeMachine = {
  ...TEMPLATE_STAGES.s3,
  warnings: TEMPLATE_STAGES.s3.warnings.map((warning, index) => ({ ...warning, id: 'f' + String(index) })),
} as TimeMachine;

for (const lang of ['he', 'ar'] as const) {
  const text = lang === 'he' ? timeMachine : arabic;
  const original = lang === 'he' ? oldHebrew : oldArabic;
  test('scripted week matches every original message, reply and day in ' + lang, () => {
    const plan = buildTimeMachinePlan(timeMachineOf('stranger', lang), text);
    expect(plan.levels).toEqual(original.levels);
    expect(plan.story).toEqual({
      alerts: original.openingAlerts,
      plea: original.plea,
      thanks: original.thanks,
      afterReplay: original.afterReplay,
    });
    expect(plan.captions).toEqual(original.photoCaptions);
    expect(plan.lesson).toBe(original.end.key);
  });
  test('the delivery case plays its own warnings in ' + lang, () => {
    const stage = timeMachineOf('missing-package', lang);
    const plan = buildTimeMachinePlan(stage, text);
    expect(signsOf(plan.levels).map((s) => s.t)).toEqual(stage.warnings.map((w) => w.text));
    expect(plan.lesson).toBe(stage.lesson);
  });
}

test('a unit in the template plays its own signs among the ordinary messages', () => {
  const plan = buildTimeMachinePlan(stage, timeMachine);
  expect(plan.levels.map((level) => level.type)).toEqual(['dm', 'group', 'notify']);
  expect(signsOf(plan.levels).map((sign) => sign.label)).toEqual(['בקשת תמונה', 'פגישה', 'קישור']);
});

test('each sign is on the screen it asks for, and without one the third goes to the notifications', () => {
  const [chat, group, alerts] = buildTimeMachinePlan(stage, timeMachine).levels;
  expect(chat?.msgs.filter(isSign).map((sign) => sign.label)).toEqual(['בקשת תמונה']);
  expect(group?.msgs.filter(isSign).map((sign) => sign.label)).toEqual(['פגישה']);
  expect(alerts?.msgs.filter(isSign).map((sign) => sign.label)).toEqual(['קישור']);
});

test('the ordinary messages are around them, and a tricky message comes before a sign', () => {
  const [chat] = buildTimeMachinePlan(stage, timeMachine).levels;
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
  const plan = buildTimeMachinePlan(stage, timeMachine);
  expect(plan.levels[0]?.name).toBe('אורי');
  expect(plan.levels[1]?.name).toBe(timeMachine.otherUnits.groupName);
  const sign = signsOf(plan.levels)[0];
  expect(sign?.from).toBe(timeMachine.otherUnits.defaults.from);
});

test('the unit’s own story and lesson win, and the content fills in what is missing', () => {
  const plan = buildTimeMachinePlan(stage, timeMachine);
  expect(plan.story.plea).toBe('עזרי לי עם בריונים');
  expect(plan.story.thanks).toBe('תודה על העזרה');
  expect(plan.story.afterReplay).toBe(timeMachine.otherUnits.story.afterReplay);
  expect(plan.story.alerts).toEqual(timeMachine.otherUnits.story.alerts);
  expect(plan.lesson).toBe('שיעור על סימני אזהרה');
  expect(buildTimeMachinePlan({ warnings: stage.warnings }, timeMachine).lesson).toBe(
    timeMachine.otherUnits.lesson,
  );
});

test('the signs are numbered in the order the unit has them', () => {
  const names = signsOf(buildTimeMachinePlan(stage, timeMachine).levels).map((sign) => sign.f);
  expect(names).toEqual(['f0', 'f1', 'f2']);
});
