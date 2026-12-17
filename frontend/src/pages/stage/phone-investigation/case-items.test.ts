import { expect, test } from 'vitest';
import { phoneInvestigation as story } from '../../../content/he/phone-investigation.ts';
import { createI18n } from '../../../i18n/i18n.ts';
import { PSEUDO_LANG } from '../../../i18n/languages.ts';
import { pseudoLocalize } from '../../../i18n/pseudo.ts';
import { caseItems, itemId, kindOf } from './case-items.ts';

const items = caseItems(story, createI18n({ lng: 'he' }).t);
const item = (id: string) => {
  const found = items.get(id);
  if (!found) throw new Error(`No item ${id}`);
  return found;
};

test('every key of every pair is on an item, so every link can be made', () => {
  const keys = new Set([...items.values()].map(({ key }) => key));
  for (const { a, b } of story.pairs) {
    expect(keys, a).toContain(a);
    expect(keys, b).toContain(b);
  }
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

test('an item without a date of its own takes the first date in its text', () => {
  expect(item(itemId.game('gift'))).toMatchObject({
    key: 'gift',
    text: '17.11 · היסטוריית מתנות\n🎁 קיבלת מתנה מדני_15\n100 כוכבים',
    date: '17.11',
    source: 'כוכבים',
  });
  expect(item(itemId.game('achievement')).date).toBe('');
});

test('the screen’s own labels are part of the text, and a picture goes with its item', () => {
  expect(item(itemId.photo(8, 'details')).text).toBe(
    'צולם\n23.11.2026\nמיקום\nיום הולדת של טליה\nשותף עם\nטליה',
  );
  expect(item(itemId.photo(0, 'details')).text).toMatch(/\nאף אחד$/);
  expect(item(itemId.profile('dani', 'photo'))).toMatchObject({
    key: 'daniPhoto',
    text: 'תמונת הפרופיל של דני',
    source: 'פיקסו · דני',
    visual: 'dani',
  });
  expect(item(itemId.setting(0, 1)).text).toBe('מי יכול לשלוח לי הודעות\nכולם\n›');
  expect(item(itemId.setting(0, 0)).text).toBe('חשבון פרטי\nרק חברים רואים פוסטים');
});

test('a chat with a profile photo has it as its card’s picture, without its initial; one without keeps the initial', () => {
  expect(item(itemId.threadRow('dani'))).toMatchObject({
    text: 'דני\nלמה את לא עונה?\n21:40\n3',
    visual: 'dani',
  });
  expect(item(itemId.threadRow('class')).visual).toBe('home/school-gate.jpg');
  expect(item(itemId.threadRow('mom'))).toMatchObject({ text: 'א\nאמא\nראיתי אור בחדר שלך בלילה\n08:10' });
  expect(item(itemId.threadRow('mom')).visual).toBeUndefined();
});

test('a witness’s answer: the question and the answer, from the witness, with no date', () => {
  expect(item(itemId.witnessAnswer(0, 0))).toEqual({
    id: 'witness/0/0',
    key: '',
    text: 'מתי שמת לב שמשהו השתנה אצל נועה?\nב־24.11 הצעתי לה ללכת לגלידה והיא אמרה שלא בא לה. לאחרונה אנחנו מדברות פחות.',
    date: '',
    source: 'עדות · טליה – החברה של נועה',
    visual: undefined,
  });
});

test('every item has a kind for its card’s icon: its app, Instagram for a story, or a witness', () => {
  for (const id of items.keys()) expect(kindOf(id, story.apps), id).toBeDefined();
  expect(kindOf(itemId.message('dani', 2, 0), story.apps)).toBe('msgs');
  expect(kindOf(itemId.story(0), story.apps)).toBe('instagram');
  expect(kindOf(itemId.record('calls', 0), story.apps)).toBe('calls');
  expect(kindOf(itemId.witnessAnswer(1, 0), story.apps)).toBe('witness');
  expect(kindOf('nowhere/0', story.apps)).toBeUndefined();
});

test('the IDs do not depend on the language, so a saved board is found in any language', () => {
  const pseudo = caseItems(pseudoLocalize(story), createI18n({ lng: PSEUDO_LANG }).t);
  expect([...pseudo.keys()]).toEqual([...items.keys()]);
  expect(pseudo.get(itemId.message('dani', 2, 0))?.text).not.toBe(item(itemId.message('dani', 2, 0)).text);
});
