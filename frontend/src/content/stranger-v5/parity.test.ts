// TEMPORARY, with legacy/: the migration proof. The view built from the v5 case is the story the case was converted
// from, text for text, in both languages. It goes with legacy/ when production switches to v5 (docs/phone-catalog.md,
// step 7); buildPhoneView's own behaviour is tested in phone-view/build-phone-view.test.ts, with cases that are not Noa's.
import { problemsOfPhoneCase } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import type { PhoneInvestigationText } from '../../../../backend/legacy/story/types.ts';
import { phoneCaseOf, phoneViewOf } from '../../test/phone-cases.ts';
import { phoneInvestigation as arabic } from '../../../../backend/legacy/story/ar.ts';
import { phoneInvestigation as hebrew } from '../../../../backend/legacy/story/he.ts';

/* The old story in the shape the screens read now: profiles in a list, the image search as a list of what it finds, a
   photo searchable by its flag, and Dani's picture by its file instead of its name */
const asCurrent = (story: PhoneInvestigationText): unknown => {
  const { danisPhoto, danisPhotoMatches, searchablePhotos, profiles, ...rest } = story;
  const picture = (value: unknown) => (value === 'dani' ? danisPhoto : value);
  const text = JSON.stringify(
    {
      ...rest,
      /* A call is also given the name of who was called, which the old story took from the chat */
      records: {
        ...story.records,
        calls: story.records.calls.map((call) => ({
          ...call,
          name: story.threads.find(({ id }) => id === call.thread)?.name,
        })),
      },
      apps: story.apps.map(({ color: _color, ...app }) => app),
      profiles: [profiles.talia, profiles.dani],
      imageSearch: [{ of: 'dani', title: danisPhotoMatches.title, matches: [danisPhotoMatches.match] }],
      photos: story.photos.map((photo, index) =>
        searchablePhotos.includes(index) ? { ...photo, searchable: true } : photo,
      ),
    },
    (field, value: unknown) => (field === 'visual' || field === 'photo' ? picture(value) : value),
  );
  return JSON.parse(text);
};

/* What the old story called an item (`key`, `collectible`, `photoKey`) the new one calls by the item's id and `clue`;
   the converter's own test proves the two agree, item by item. Here every other word is compared, so those fields,
   the ids of items and the ends of the links (which are keys in the old story and ids in the new) are left out */
const ITEM_FIELDS = new Set(['key', 'collectible', 'photoKey', 'clue', 'a', 'b', 'of']);

const idsOf = (value: unknown, found = new Set<string>()): Set<string> => {
  if (Array.isArray(value)) for (const each of value) idsOf(each, found);
  else if (typeof value === 'object' && value !== null)
    for (const [field, each] of Object.entries(value)) {
      if (field === 'id' && typeof each === 'string') found.add(each);
      else idsOf(each, found);
    }
  return found;
};

const words = (value: unknown, keep: ReadonlySet<string>): unknown => {
  if (Array.isArray(value)) return value.map((each) => words(each, keep));
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([field, each]) => !ITEM_FIELDS.has(field) && !(field === 'id' && !keep.has(String(each))))
      .map(([field, each]) => [
        field,
        field === 'byPair' ? Object.values(each as object) : words(each, keep),
      ]),
  );
};

const clues = (value: unknown, field: string): number =>
  JSON.stringify(value).split(`"${field}":`).length - 1;

describe.each([
  ['he', hebrew],
  ['ar', arabic],
] as const)('the %s story made from the v5 case', (lang, legacy) => {
  test('the case is valid', () => {
    expect(problemsOfPhoneCase(phoneCaseOf('stranger', lang))).toEqual([]);
  });

  test('is the old story, text for text', () => {
    const ownIds = idsOf(legacy);
    expect(words(phoneViewOf('stranger', lang), ownIds)).toEqual(words(asCurrent(legacy), ownIds));
  });

  test('has the same clues: the 12 pieces of evidence and the 6 distractors', () => {
    const story = phoneViewOf('stranger', lang);
    expect(clues(story, 'clue')).toBe(18);
    expect(clues(legacy, 'key') + clues(legacy, 'collectible') + clues(legacy, 'photoKey')).toBe(18);
  });

  test('keeps the order of everything the screens number by position', () => {
    const story = phoneViewOf('stranger', lang);
    expect(
      story.threads.map(({ id, days }) => [id, days.map(({ date, messages }) => [date, messages.length])]),
    ).toEqual(
      legacy.threads.map(({ id, days }) => [id, days.map(({ date, messages }) => [date, messages.length])]),
    );
    expect(story.pixoNotifications.map(({ text }) => text)).toEqual(
      legacy.pixoNotifications.map(({ text }) => text),
    );
    expect(story.photos.map(({ title }) => title)).toEqual(legacy.photos.map(({ title }) => title));
    expect(story.records.calls.map(({ thread, kind }) => `${thread}:${kind}`)).toEqual(
      legacy.records.calls.map(({ thread, kind }) => `${thread}:${kind}`),
    );
  });
});
