import { expect, test } from 'vitest';
import { phoneViewOf } from '../../../test/phone-cases.ts';
import { createI18n } from '../../../i18n/i18n.ts';
import { PSEUDO_LANG } from '../../../i18n/languages.ts';
import { pseudoLocalize } from '../../../i18n/pseudo.ts';
import { caseItems } from './case-items.ts';

const story = phoneViewOf('stranger', 'he');

const items = caseItems(story, createI18n({ lng: 'he' }).t);
const item = (id: string) => {
  const found = items.get(id);
  if (!found) throw new Error(`No item ${id}`);
  return found;
};

const linked = new Set(story.pairs.flatMap(({ a, b }) => [a, b]));
const evidence = [...items.values()].filter(({ id }) => linked.has(id));
const distractors = [...items.values()].filter(({ id }) => !linked.has(id));

test('the case "the friendly stranger": 18 items to collect, 12 of them evidence in 6 links, each in exactly one link', () => {
  expect(items.size).toBe(18);
  expect(evidence).toHaveLength(12);
  expect(distractors).toHaveLength(6);
  expect(story.pairs).toHaveLength(6);
  const ids = evidence.map(({ id }) => id);
  expect(new Set(ids).size).toBe(12);
  const pairIds = story.pairs.flatMap(({ a, b }) => [a, b]);
  expect(new Set(pairIds).size).toBe(12);
  expect([...ids].sort()).toEqual([...pairIds].sort());
  for (const { answer, wrong } of story.pairs) {
    expect(wrong).toHaveLength(3);
    expect(wrong).not.toContain(answer);
  }
});

test('the evidence is where the case puts it: 7 in messages, 3 in Pixo, 1 in the image search, 1 in Instagram', () => {
  const byApp = new Map<string, number>();
  for (const { place } of evidence) byApp.set(place.app, (byApp.get(place.app) ?? 0) + 1);
  expect(Object.fromEntries(byApp)).toEqual({ messages: 7, pixo: 3, 'image-search': 1, instagram: 1 });
  const messages = evidence.filter(({ place }) => place.app === 'messages');
  const inThread = (name: string) => messages.filter(({ source }) => source.endsWith(name));
  expect(inThread('דני')).toHaveLength(5);
  expect(inThread('טליה')).toHaveLength(1);
  expect(inThread('אמא')).toHaveLength(1);
});

test('a message: its text and time, the day of its thread, and the thread as its source', () => {
  expect(item('birthday-msg')).toEqual({
    id: 'birthday-msg',
    place: { app: 'messages' },
    text: 'ראיתי שיום ההולדת שלך ב־14 במרץ, מזל טוב באיחור!\n18:00',
    date: '20.11',
    source: 'הודעות · דני',
    visual: undefined,
  });
});

test('the gift is a notification in Pixo, and the draft is in Mom’s chat', () => {
  expect(item('gift')).toMatchObject({
    place: { app: 'pixo', section: 'notifications' },
    text: 'דני שלח לך מתנה!\nקיבלת 100 כוכבים ⭐\n18.11',
    date: '18.11',
    source: 'פיקסו · התראות',
    visual: 'stage-3/star-gamer12-headset.jpg',
  });
  expect(item('draft')).toMatchObject({ place: { app: 'messages' }, date: '30.11', source: 'הודעות · אמא' });
});

test('profile photos and the search result keep their ids and pictures', () => {
  expect(item('dani-photo')).toMatchObject({
    place: { app: 'pixo' },
    text: 'תמונת הפרופיל של דני',
    source: 'פיקסו · דני',
    visual: 'stage-3/star-gamer12-headset.jpg',
  });
  expect(item('profile').place).toEqual({ app: 'pixo' });
  expect(item('stolen')).toMatchObject({ place: { app: 'image-search' }, source: 'חיפוש תמונה' });
});

test('the 6 distractors: collected like evidence, in no pair, so they link to nothing', () => {
  expect(distractors.map(({ id }) => id).sort()).toEqual(
    ['post-2', 'post-3', 'msg-mom-4', 'note-diary-1', 'call-6', 'mail-1'].sort(),
  );
  expect(item('post-2')).toMatchObject({
    text: 'אימון כדורסל היום!\n19.11 · פוסט ציבורי',
    source: 'אינסטגרם',
    visual: 'bundled/gallery/basketball.webp',
  });
  expect(item('call-6')).toMatchObject({
    place: { app: 'calls' },
    text: 'שיחה שלא נענתה\n26.11 13:10',
    date: '26.11',
    source: 'שיחות · אמא',
  });
  expect(item('mail-1').place).toEqual({ app: 'mail' });
});

test('ordinary parts of Noa’s life are not collected', () => {
  for (const id of [
    'msg-dani-1',
    'msg-talia-1',
    'pixo-talia',
    'ig-profile',
    'mail-2',
    'call-1',
    'note-diary-2',
    'photo-1',
    'screen-time',
    'search-1',
  ])
    expect(items.has(id), id).toBe(false);
});

test('the IDs do not depend on the language, so a saved board is found in any language', () => {
  const pseudo = caseItems(pseudoLocalize(story), createI18n({ lng: PSEUDO_LANG }).t);
  expect([...pseudo.keys()]).toEqual([...items.keys()]);
  expect(pseudo.get('birthday-msg')?.text).not.toBe(item('birthday-msg').text);
});
