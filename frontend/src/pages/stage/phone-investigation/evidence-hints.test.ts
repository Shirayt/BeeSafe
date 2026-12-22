import { expect, test } from 'vitest';
import { phoneViewOf } from '../../../test/phone-cases.ts';
import { createI18n } from '../../../i18n/i18n.ts';
import { caseItems, type CaseItem } from './case-items.ts';
import { evidenceHint } from './evidence-hints.ts';

const story = phoneViewOf('stranger', 'he');

const items = caseItems(story, createI18n({ lng: 'he' }).t);
const hintOf = (id: string, inItems: ReadonlyMap<string, CaseItem> = items, pairs = story.pairs) => {
  const item = inItems.get(id);
  if (!item) throw new Error(`No item ${id}`);
  return evidenceHint(item, inItems, pairs);
};

test('each item of evidence shows where the item it links to is: its app, and Pixo’s notifications as a place of their own', () => {
  const expected: Record<string, unknown> = {
    ['guilt']: [{ app: 'pixo', section: 'notifications' }],
    ['gift']: [{ app: 'messages' }],
    ['profile']: [{ app: 'messages' }],
    ['school-msg']: [{ app: 'pixo' }],
    ['dani-photo']: [{ app: 'image-search' }],
    ['stolen']: [{ app: 'pixo' }],
    ['birthday']: [{ app: 'messages' }],
    ['birthday-msg']: [{ app: 'instagram' }],
    ['draft']: [{ app: 'messages' }],
    ['help']: [{ app: 'messages' }],
    ['secret']: [{ app: 'messages' }],
    ['move']: [{ app: 'messages' }],
  };
  const evidence = [...items.values()].filter(({ id }) => id in expected);
  expect(evidence.map(({ id }) => id).sort()).toEqual(Object.keys(expected).sort());
  for (const { id } of evidence) expect(hintOf(id), id).toEqual({ linked: true, places: expected[id] });
});

test('each of the 6 distractors links to nothing', () => {
  const linked = new Set(story.pairs.flatMap(({ a, b }) => [a, b]));
  const distractors = [...items.values()].filter(({ id }) => !linked.has(id));
  expect(distractors).toHaveLength(6);
  for (const { id } of distractors) expect(hintOf(id), id).toEqual({ linked: false });
});

test('a place is the item’s app, and the part of it when it has one', () => {
  expect(items.get('gift')?.place).toEqual({ app: 'pixo', section: 'notifications' });
  expect(items.get('dani-photo')?.place).toEqual({ app: 'pixo' });
  expect(items.get('call-6')?.place).toEqual({ app: 'calls' });
});

test('a future case: an item in several links shows each place once, and an id with no item shows no link', () => {
  const item = (id: string, place: CaseItem['place']): [string, CaseItem] => [
    id,
    { id, text: '', date: '', source: '', place },
  ];
  const future = new Map([
    item('invite', { app: 'mail' }),
    item('first', { app: 'messages' }),
    item('second', { app: 'messages' }),
    item('third', { app: 'pixo', section: 'notifications' }),
    item('night', { app: 'screen-time' }),
    item('lonely', { app: 'notes' }),
  ]);
  const pairs = [
    { a: 'invite', b: 'first', answer: '', wrong: [] },
    { a: 'second', b: 'invite', answer: '', wrong: [] },
    { a: 'invite', b: 'third', answer: '', wrong: [] },
    { a: 'night', b: 'invite', answer: '', wrong: [] },
    { a: 'lonely', b: 'missing', answer: '', wrong: [] },
  ].map((pair, index) => ({ id: `pair-${String(index)}`, ...pair }));
  expect(hintOf('invite', future, pairs)).toEqual({
    linked: true,
    places: [{ app: 'messages' }, { app: 'pixo', section: 'notifications' }, { app: 'screen-time' }],
  });
  expect(hintOf('night', future, pairs)).toEqual({ linked: true, places: [{ app: 'mail' }] });
  expect(hintOf('lonely', future, pairs)).toEqual({ linked: false });
});
