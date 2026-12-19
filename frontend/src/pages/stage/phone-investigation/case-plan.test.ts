import { LINKS_TO_WIN, parseUnit, type StoredUnit, type Unit } from '@beesafe/shared';
import { expect, test } from 'vitest';
import arabicUnits from '../../../../../backend/content/ar/units.json';
import hebrewUnits from '../../../../../backend/content/he/units.json';
import { phoneInvestigation as arabic } from '../../../content/ar/phone-investigation.ts';
import { phoneInvestigation as hebrew } from '../../../content/he/phone-investigation.ts';
import type { PhoneInvestigationText } from '../../../content/types.ts';
import { createI18n } from '../../../i18n/i18n.ts';
import { unit as storedUnit } from '../../../test/fixtures.ts';
import { caseItems, itemId } from './case-items.ts';
import { caseFor } from './case-plan.ts';

/* A ready unit as the server stores it: checked by the template, with its id */
function ready(units: unknown[], id: string): Unit & { id: string } {
  const parsed = parseUnit(units.find((each) => (each as { id?: string }).id === id));
  if (!parsed.ok) throw new Error(`${id}: ${JSON.stringify(parsed.problems)}`);
  return { ...parsed.unit, id };
}
const LANGS = [
  { lang: 'he', units: hebrewUnits as unknown[], content: hebrew },
  { lang: 'ar', units: arabicUnits as unknown[], content: arabic },
] as const;
const { t } = createI18n({ lng: 'he' });
const itemsOf = (story: PhoneInvestigationText) => [...caseItems(story, t).values()];

test('the rich unit plays the content as it is: Noa’s phone, unchanged', () => {
  const stranger = storedUnit({ id: 'stranger', rich: true });
  expect(caseFor(stranger, hebrew)).toBe(hebrew);
  expect(caseFor(stranger, arabic)).toBe(arabic);
});

test('the everyday phone has nothing that goes on the board, and none of Noa’s case', () => {
  const nothing = storedUnit({ id: 'u1', s1: { case: 'x', intro: 'y', clues: [] } });
  for (const { content } of LANGS) {
    expect(itemsOf(caseFor(nothing, content))).toEqual([]);
    expect(content.otherUnits.phone.apps.map(({ id }) => id)).toEqual(content.apps.map(({ id }) => id));
  }
});

test.each(['bully', 'share'])(
  'the unit %s: its clues are the evidence, its decoys link to nothing, and its links are the pairs',
  (id) => {
    for (const { units, content } of LANGS) {
      const unit = ready(units, id);
      const story = caseFor(unit, content);
      const items = itemsOf(story);
      const clueIds = unit.s1.clues.map((clue) => clue.id);
      /* One item for each clue, by its key, and one without a key for each decoy */
      expect(items.filter(({ key }) => key).map(({ key }) => key)).toEqual(expect.arrayContaining(clueIds));
      expect(items.filter(({ key }) => key)).toHaveLength(clueIds.length);
      expect(items.filter(({ key }) => !key)).toHaveLength(unit.s1.decoys?.length ?? 0);
      /* The pairs are the unit's links, enough of them to win */
      expect(story.pairs).toEqual(
        unit.s1.links?.map(({ a, b, answer, wrong, hint }) => ({ a, b, answer, wrong, hint })),
      );
      expect(story.pairs.length).toBeGreaterThanOrEqual(LINKS_TO_WIN);
      for (const { a, b } of story.pairs) expect(clueIds).toEqual(expect.arrayContaining([a, b]));
      /* All the twelve apps, and the case's own texts */
      expect(story.apps).toHaveLength(12);
      expect(story.brief).toMatchObject({ title: unit.s1.case, message: [unit.s1.intro] });
      expect(story.conclusion).toEqual([unit.s1.lesson ?? unit.summary]);
      expect(story.myProfile.name).toBe(unit.s1.owner);
      expect(story.instagram.displayName).toBe(unit.s1.owner);
      expect(story.danisPhotoMatches).toBeUndefined();
    }
  },
);

test.each(['bully', 'share'])(
  'the unit %s has the same items, keys and pairs in Hebrew and in Arabic',
  (id) => {
    const [he, ar] = LANGS.map(({ units, content }) => caseFor(ready(units, id), content));
    if (!he || !ar) throw new Error('two languages');
    const shape = (story: PhoneInvestigationText) => ({
      items: itemsOf(story).map(({ id: item, key }) => [item, key]),
      pairs: story.pairs.map(({ a, b }) => [a, b]),
    });
    expect(shape(ar)).toEqual(shape(he));
  },
);

test('each clue and decoy goes where the unit says, after the everyday messages, in time order', () => {
  const story = caseFor(ready(hebrewUnits, 'bully'), hebrew);
  const thread = (name: string) => story.threads.find((each) => each.name === name);
  /* A new private chat for each person, before the everyday chats */
  expect(story.threads.slice(0, 2).map(({ name }) => name)).toEqual(['רון', 'יואב']);
  const ron = thread('רון');
  expect(ron?.days.map(({ date }) => date)).toEqual(['שני', 'רביעי']);
  expect(ron?.days[0]?.messages[0]).toMatchObject({ collectible: true });
  expect(ron?.days[1]?.messages[0]).toMatchObject({ key: 'excluded' });
  expect(thread('יואב')?.days[0]?.messages[0]).toMatchObject({
    key: 'threat',
    text: 'אם תספר למורה זה רק יהיה יותר גרוע',
  });
  /* The group, with its name in the unit: the everyday messages, then the unit's, each with who wrote it */
  const group = story.threads.find(({ id }) => id === 'class');
  expect(group?.name).toBe("ח'2, הכיתה");
  expect(group?.days.map(({ date }) => date)).toEqual(['24.11', 'ראשון', 'שני']);
  expect(group?.days[1]?.messages[0]?.text).toBe('יואב: שוב הלוזר הגיע 😂 כבר פעם שלישית השבוע');
  /* The alerts newest first, before the everyday ones; the note line in the diary */
  expect(story.pixoNotifications.slice(0, 3).map(({ key, collectible }) => key ?? collectible)).toEqual([
    true,
    'laughs',
    'photo',
  ]);
  expect(story.notes.find(({ id }) => id === 'diary')?.entries.at(-1)).toMatchObject({ key: 'withdrawal' });
  /* The badge counts the chats with something new */
  expect(story.apps.find(({ id }) => id === 'msgs')?.badge).toBe(3);
});

test('the posts of "share" are the first in Instagram, newest first, with their pictures', () => {
  const story = caseFor(ready(hebrewUnits, 'share'), hebrew);
  const posts = story.instagram.posts;
  expect(posts.slice(0, 6).map(({ key, collectible }) => key ?? collectible)).toEqual([
    'routine',
    'park',
    'number',
    'street',
    true,
    'public',
  ]);
  expect(posts[3]).toMatchObject({ visual: 'places/village-street.jpg', detail: 'שני' });
  expect(story.instagram.counts.posts).toBe(posts.length);
  /* The decoy from mom goes in the everyday chat with her, not a new one */
  expect(story.threads.filter(({ name }) => name === 'אמא')).toHaveLength(1);
  expect(story.threads.find(({ id }) => id === 'mom')?.days.at(-1)?.messages[0]).toMatchObject({
    collectible: true,
  });
});

test('the item IDs of a unit come from where its clues are, so a saved board finds them again', () => {
  const story = caseFor(ready(hebrewUnits, 'bully'), hebrew);
  const ids = new Set(caseItems(story, t).keys());
  expect(ids).toContain(itemId.message('chat-threat', 0, 0));
  expect(ids).toContain(itemId.message('class', 1, 0));
  expect(ids).toContain(itemId.pixoNotification(1));
});

/* A unit of version 4, as a teacher may have saved it: clues without IDs, places, decoys or links */
function oldUnit(): StoredUnit {
  const unit = ready(hebrewUnits, 'bully');
  const clues = unit.s1.clues.map(({ title, text, why, step }) => ({
    title,
    text,
    why,
    ...(step && { step }),
  }));
  const { case: title, intro, lesson } = unit.s1;
  return { ...unit, s1: { case: title, intro, clues, ...(lesson && { lesson }) } };
}

test('a unit without links still plays: each clue linked to the next, with the general explanations', () => {
  const story = caseFor(oldUnit(), hebrew);
  expect(story.pairs.map(({ a, b }) => `${a}-${b}`)).toEqual(['c0-c1', 'c1-c2', 'c2-c3', 'c3-c4', 'c4-c5']);
  expect(story.pairs[0]).toMatchObject(hebrew.otherUnits.inOrder);
  expect(story.pairs.length).toBeGreaterThanOrEqual(LINKS_TO_WIN);
  expect(story.myProfile.name).toBe(hebrew.otherUnits.owner);
});

test('a clue without a place goes where stage 1 has always put it: two in a chat, two in the group, the rest in the alerts', () => {
  const story = caseFor(oldUnit(), hebrew);
  const keysIn = (threadId: string) =>
    story.threads
      .find(({ id }) => id === threadId)
      ?.days.flatMap(({ messages }) => messages.flatMap(({ key }) => key ?? []));
  expect(keysIn('chat-c0')).toEqual(['c0', 'c1']);
  expect(story.threads[0]?.name).toBe(hebrew.otherUnits.from);
  expect(keysIn('class')).toEqual(['c2', 'c3']);
  expect(story.pixoNotifications.flatMap(({ key }) => key ?? [])).toEqual(['c5', 'c4']);
});
