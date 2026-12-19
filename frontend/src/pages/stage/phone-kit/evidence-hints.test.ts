import { expect, test } from 'vitest';
import { phoneInvestigation as story } from '../../../content/he/phone-investigation.ts';
import { createI18n } from '../../../i18n/i18n.ts';
import { placeOf, type CaseItem } from './case-item.ts';
import { caseItems, itemId } from '../phone-investigation/case-items.ts';
import { evidenceHint } from './evidence-hints.ts';

const items = caseItems(story, createI18n({ lng: 'he' }).t);
const hintOf = (id: string, inItems: ReadonlyMap<string, CaseItem> = items, pairs = story.pairs) => {
  const item = inItems.get(id);
  if (!item) throw new Error(`No item ${id}`);
  return evidenceHint(item, inItems, pairs, story.apps);
};

test('each item of evidence shows where the item it links to is: its app, and Pixo’s notifications as a place of their own', () => {
  const expected: Record<string, unknown> = {
    [itemId.message('dani', 3, 2)]: [{ app: 'pixo', kind: 'pixo', section: 'notifications' }],
    [itemId.pixoNotification(1)]: [{ app: 'msgs', kind: 'msgs' }],
    [itemId.myProfile()]: [{ app: 'msgs', kind: 'msgs' }],
    [itemId.message('dani', 2, 1)]: [{ app: 'pixo', kind: 'pixo' }],
    [itemId.profile('dani', 'photo')]: [{ app: 'search', kind: 'search' }],
    [itemId.searchResult('match')]: [{ app: 'pixo', kind: 'pixo' }],
    [itemId.instagramPost(0)]: [{ app: 'msgs', kind: 'msgs' }],
    [itemId.message('dani', 2, 0)]: [{ app: 'instagram', kind: 'instagram' }],
    [itemId.draft('mom')]: [{ app: 'msgs', kind: 'msgs' }],
    [itemId.message('talia', 2, 0)]: [{ app: 'msgs', kind: 'msgs' }],
    [itemId.message('dani', 4, 0)]: [{ app: 'msgs', kind: 'msgs' }],
    [itemId.message('dani', 5, 0)]: [{ app: 'msgs', kind: 'msgs' }],
  };
  const evidence = [...items.values()].filter(({ key }) => key);
  expect(evidence.map(({ id }) => id).sort()).toEqual(Object.keys(expected).sort());
  for (const { id } of evidence) expect(hintOf(id), id).toEqual({ linked: true, places: expected[id] });
});

test('each of the 6 distractors links to nothing', () => {
  const distractors = [...items.values()].filter(({ key }) => !key);
  expect(distractors).toHaveLength(6);
  for (const { id } of distractors) expect(hintOf(id), id).toEqual({ linked: false });
});

test('a place comes from the item’s ID: its app, and the part of it when it has one', () => {
  expect(placeOf(itemId.pixoNotification(0), story.apps)).toEqual({
    app: 'pixo',
    kind: 'pixo',
    section: 'notifications',
  });
  expect(placeOf(itemId.profile('dani', 'photo'), story.apps)).toEqual({ app: 'pixo', kind: 'pixo' });
  expect(placeOf(itemId.call(5), story.apps)).toEqual({ app: 'calls', kind: 'calls' });
  expect(placeOf('nowhere/1', story.apps)).toBeUndefined();
});

test('a future case: an item in several links shows each place once, and a key with no item shows no link', () => {
  const item = (id: string, key: string): [string, CaseItem] => [
    id,
    { id, key, text: '', date: '', source: '' },
  ];
  const future = new Map([
    item('mail/0', 'invite'),
    item('msgs/a/0/0', 'first'),
    item('msgs/b/0/0', 'second'),
    item('pixo/notifications/0', 'third'),
    item('time/chart', 'night'),
    item('notes/diary/0', 'lonely'),
  ]);
  const pairs = [
    { a: 'invite', b: 'first', answer: '', wrong: [] },
    { a: 'second', b: 'invite', answer: '', wrong: [] },
    { a: 'invite', b: 'third', answer: '', wrong: [] },
    { a: 'night', b: 'invite', answer: '', wrong: [] },
    { a: 'lonely', b: 'missing', answer: '', wrong: [] },
  ];
  expect(hintOf('mail/0', future, pairs)).toEqual({
    linked: true,
    places: [
      { app: 'msgs', kind: 'msgs' },
      { app: 'pixo', kind: 'pixo', section: 'notifications' },
      { app: 'time', kind: 'time' },
    ],
  });
  expect(hintOf('time/chart', future, pairs)).toEqual({
    linked: true,
    places: [{ app: 'mail', kind: 'mail' }],
  });
  expect(hintOf('notes/diary/0', future, pairs)).toEqual({ linked: false });
});
