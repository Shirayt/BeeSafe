import type { Unit } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { phoneCase } from './phone-case.ts';

type S1Clue = Unit['s1']['clues'][number];
type S2Message = Unit['s2']['messages'][number];

const clue = (n: number, fields: Partial<S1Clue> = {}): S1Clue => ({
  title: `ראיה ${String(n)}`,
  text: `הודעה ${String(n)}`,
  why: `כי ${String(n)}`,
  ...fields,
});
const message = (n: number, flag: boolean): S2Message => ({
  from: 'מישהו',
  text: `${flag ? 'דגל' : 'בטוחה'} ${String(n)}`,
  flag,
  why: `הסבר ${String(n)}`,
});
const unit = (clues: S1Clue[], messages: S2Message[]) =>
  ({ s1: { case: 'תיק', intro: 'סיפור', clues }, s2: { messages } }) as unknown as Pick<Unit, 's1' | 's2'>;

const SIX = [1, 2, 3, 4, 5, 6].map((n) => clue(n));
const SAFE = [1, 2, 3, 4, 5, 6].map((n) => message(n, false));

test('clues without a screen: two in the chat, two in the group, two in the alerts', () => {
  const { clues } = phoneCase(unit(SIX, SAFE));
  expect(clues.map(({ key, app }) => `${key}:${app}`)).toEqual([
    'c0:chat',
    'c1:chat',
    'c2:group',
    'c3:group',
    'c4:alerts',
    'c5:alerts',
  ]);
});

test('a clue’s screen puts it in that app, and only the clues the game uses are taken', () => {
  const many = [clue(1, { screen: 'alerts' }), ...SIX];
  const { clues } = phoneCase(unit(many, SAFE));
  expect(clues).toHaveLength(6);
  expect(clues[0]).toMatchObject({ key: 'c0', app: 'alerts', title: 'ראיה 1', why: 'כי 1', text: 'הודעה 1' });
});

test('an ordinary safe message from stage 2 before each of an app’s first two clues, dealt to the apps in turn', () => {
  const messages = [message(0, true), ...SAFE];
  const { messages: byApp } = phoneCase(unit(SIX, messages));
  expect(byApp.chat.map((each) => `${each.kind}:${each.text}@${each.time}`)).toEqual([
    'ordinary:בטוחה 1@18:02',
    'clue:הודעה 1@18:40',
    'ordinary:בטוחה 4@19:15',
    'clue:הודעה 2@20:31',
  ]);
  expect(byApp.group.filter((each) => each.kind === 'ordinary').map((each) => each.key)).toEqual([
    'g1_0',
    'g1_1',
  ]);
  expect(byApp.alerts.map((each) => each.text)).toEqual(['בטוחה 3', 'הודעה 5', 'בטוחה 6', 'הודעה 6']);
});

test('fewer safe messages: the clues stand alone', () => {
  const { messages } = phoneCase(unit(SIX, [message(1, false)]));
  expect(messages.chat.map((each) => each.kind)).toEqual(['ordinary', 'clue', 'clue']);
  expect(messages.group.map((each) => each.kind)).toEqual(['clue', 'clue']);
});

test('the pattern at the end: the first four clues, by their step and their name, or by their name alone', () => {
  const clues = [clue(1, { step: 'אמון' }), clue(2), ...SIX];
  expect(phoneCase(unit(clues, SAFE)).chain).toEqual([
    ['אמון', 'ראיה 1'],
    ['ראיה 2', ''],
    ['ראיה 1', ''],
    ['ראיה 2', ''],
  ]);
});
