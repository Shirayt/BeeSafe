import { expect, test } from 'vitest';
import { phoneInvestigation as story } from '../../../content/he/phone-investigation.ts';
import { createI18n } from '../../../i18n/i18n.ts';
import { PSEUDO_LANG } from '../../../i18n/languages.ts';
import { pseudoLocalize } from '../../../i18n/pseudo.ts';
import { caseItems, itemId } from './case-items.ts';
import { kindOf } from '../phone-kit/case-item.ts';

const items = caseItems(story, createI18n({ lng: 'he' }).t);
const item = (id: string) => {
  const found = items.get(id);
  if (!found) throw new Error(`No item ${id}`);
  return found;
};

const evidence = [...items.values()].filter(({ key }) => key !== '');
const distractors = [...items.values()].filter(({ key }) => key === '');

test('the case "the friendly stranger": 18 items to collect, 12 of them evidence in 6 links, each in exactly one link', () => {
  expect(items.size).toBe(18);
  expect(evidence).toHaveLength(12);
  expect(distractors).toHaveLength(6);
  expect(story.pairs).toHaveLength(6);
  const keys = evidence.map(({ key }) => key);
  expect(new Set(keys).size).toBe(12);
  const pairKeys = story.pairs.flatMap(({ a, b }) => [a, b]);
  expect(new Set(pairKeys).size).toBe(12);
  expect([...keys].sort()).toEqual([...pairKeys].sort());
  for (const { answer, wrong } of story.pairs) {
    expect(wrong).toHaveLength(3);
    expect(wrong).not.toContain(answer);
  }
});

test('the evidence is where the case puts it: 7 in messages, 3 in Pixo, 1 in the image search, 1 in Instagram', () => {
  const byApp = new Map<string, number>();
  for (const { id } of evidence) {
    const kind = kindOf(id, story.apps) ?? '';
    byApp.set(kind, (byApp.get(kind) ?? 0) + 1);
  }
  expect(Object.fromEntries(byApp)).toEqual({ msgs: 7, pixo: 3, search: 1, instagram: 1 });
  const messages = evidence.map(({ id }) => id).filter((id) => id.startsWith('msgs/'));
  expect(messages.filter((id) => id.startsWith('msgs/dani/'))).toHaveLength(5);
  expect(messages.filter((id) => id.startsWith('msgs/talia/'))).toHaveLength(1);
  expect(messages.filter((id) => id.startsWith('msgs/mom/'))).toHaveLength(1);
});

test('a message: its text and time, the day of its thread, and the thread as its source', () => {
  expect(item(itemId.message('dani', 2, 0))).toEqual({
    id: 'msgs/dani/2/0',
    key: 'birthdayMsg',
    text: 'ראיתי שיום ההולדת שלך ב־14 במרץ, מזל טוב באיחור!\n18:00',
    date: '20.11',
    source: 'הודעות · דני',
    visual: undefined,
  });
});

test('the gift is a notification in Pixo, and the draft is in Mom’s chat', () => {
  expect(item(itemId.pixoNotification(1))).toMatchObject({
    key: 'gift',
    text: 'דני שלח לך מתנה!\nקיבלת 100 כוכבים ⭐\n18.11',
    date: '18.11',
    source: 'פיקסו · התראות',
    visual: 'dani',
  });
  expect(item(itemId.draft('mom'))).toMatchObject({ key: 'draft', date: '30.11', source: 'הודעות · אמא' });
  expect(kindOf(itemId.draft('mom'), story.apps)).toBe('msgs');
  expect(kindOf(itemId.pixoNotification(1), story.apps)).toBe('pixo');
});

test('profile photos and the search result keep their keys and pictures', () => {
  expect(item(itemId.profile('dani', 'photo'))).toMatchObject({
    key: 'daniPhoto',
    text: 'תמונת הפרופיל של דני',
    source: 'פיקסו · דני',
    visual: 'dani',
  });
  expect(item(itemId.myProfile()).key).toBe('profile');
  expect(item(itemId.searchResult('match'))).toMatchObject({ key: 'stolen', source: 'חיפוש תמונה' });
});

test('the 6 distractors: collected like evidence, with no key, so they link to nothing', () => {
  expect(distractors.map(({ id }) => id).sort()).toEqual(
    [
      itemId.instagramPost(1),
      itemId.instagramPost(2),
      itemId.message('mom', 1, 0),
      itemId.noteEntry('diary', 0),
      itemId.call(5),
      itemId.mail(0),
    ].sort(),
  );
  expect(item(itemId.instagramPost(1))).toMatchObject({
    key: '',
    text: 'אימון כדורסל היום!\n19.11 · פוסט ציבורי',
    source: 'אינסטגרם',
    visual: 'bundled/gallery/basketball.webp',
  });
  expect(item(itemId.call(5))).toMatchObject({
    key: '',
    text: 'שיחה שלא נענתה\n26.11 13:10',
    date: '26.11',
    source: 'שיחות · אמא',
  });
  expect(kindOf(itemId.call(5), story.apps)).toBe('calls');
  expect(kindOf(itemId.mail(0), story.apps)).toBe('mail');
});

test('ordinary parts of Noa’s life are not collected', () => {
  for (const id of [
    itemId.message('dani', 0, 0),
    itemId.message('class', 0, 0),
    itemId.message('mom', 0, 0),
    itemId.threadRow('dani'),
    itemId.profile('talia', 'photo'),
    itemId.instagram('account'),
    itemId.mail(1),
    itemId.call(0),
    itemId.noteEntry('diary', 1),
    itemId.shot(0),
    itemId.screenTime('chart'),
    itemId.searchResult('noMatch'),
  ])
    expect(items.has(id), id).toBe(false);
});

test('the IDs do not depend on the language, so a saved board is found in any language', () => {
  const pseudo = caseItems(pseudoLocalize(story), createI18n({ lng: PSEUDO_LANG }).t);
  expect([...pseudo.keys()]).toEqual([...items.keys()]);
  expect(pseudo.get(itemId.message('dani', 2, 0))?.text).not.toBe(item(itemId.message('dani', 2, 0)).text);
});
