// Step 3 of docs/phone-catalog.md: Noa's phone investigation as a version 5 phone case, in Hebrew and Arabic.
// These tests are what says nothing was lost on the way: the old stories are read from the frontend, and every
// text in them must be in the converted case.
import { readFileSync } from 'node:fs';
import {
  adviceOfPhoneCase,
  isRecord,
  problemsOfPhoneCase,
  translationProblemsV5,
  type PhoneCase,
} from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { phoneInvestigation as arabic } from '../../../frontend/src/content/stranger-v5/legacy/ar.ts';
import { phoneInvestigation as hebrew } from '../../../frontend/src/content/stranger-v5/legacy/he.ts';
import type { PhoneInvestigationText } from '../../../frontend/src/content/stranger-v5/legacy/types.ts';
import {
  convertStrangerCase,
  REPO_ROOT,
  STRANGER_PATHS,
  fileText,
  strangerFiles,
} from '../../scripts/convert-stranger-v5.ts';

const read = (path: string): unknown => JSON.parse(readFileSync(new URL(path, REPO_ROOT), 'utf8'));
const stories = { he: hebrew, ar: arabic } as const;
const cases = {
  he: read(STRANGER_PATHS.he) as PhoneCase,
  ar: read(STRANGER_PATHS.ar) as PhoneCase,
};

/** Every text in a value, with where it is, as `threads.2.days.0.date` */
function leaves(value: unknown, path = ''): { path: string; text: string }[] {
  if (typeof value === 'string') return [{ path, text: value }];
  if (Array.isArray(value))
    return value.flatMap((entry, i) => leaves(entry, path ? `${path}.${String(i)}` : String(i)));
  if (isRecord(value))
    return Object.entries(value).flatMap(([name, entry]) => leaves(entry, path ? `${path}.${name}` : name));
  return [];
}

/**
 * Old fields that are not texts the student reads: names that tie one part of the old story to another (an ID, a key,
 * a picture's file, the chat a call is with). The new case ties them with its own IDs, which the other tests check.
 * `apps.N.color` is the only content the case does not keep, and `NOT_KEPT` in the converter says why.
 */
const STRUCTURAL = [
  /(^|\.)id$/,
  /(^|\.)key$/,
  /(^|\.)(visual|art|cover|photo|photoKey|danisPhoto)$/,
  /^records\.calls\.\d+\.thread$/,
  /^pairs\.\d+\.(a|b)$/,
  /^dock\.\d+$/,
  /^apps\.\d+\.color$/,
];

describe.each(['he', 'ar'] as const)('the %s story', (lang) => {
  const story: PhoneInvestigationText = stories[lang];
  const phoneCase = cases[lang];

  test('the committed file is what the converter makes now', () => {
    const files = strangerFiles();
    expect(fileText(files[STRANGER_PATHS[lang]])).toBe(fileText(phoneCase));
  });

  test('is a valid phone case', () => {
    expect(problemsOfPhoneCase(phoneCase)).toEqual([]);
  });

  test('every text of the old story is in the new case', () => {
    const kept = leaves(phoneCase).map(({ text }) => text);
    const missing = leaves(story).filter(({ path, text }) => {
      if (path.startsWith('images.') || STRUCTURAL.some((pattern) => pattern.test(path))) return false;
      if (kept.some((text_) => text_.includes(text))) return false;
      /* A message in the class group was written "Mia: who knows…", and is now a sender and a text */
      const sender = /^([^:]+): (.+)$/s.exec(text);
      return !(sender && kept.includes(sender[1] ?? '') && kept.some((t) => t.includes(sender[2] ?? '')));
    });
    expect(missing).toEqual([]);
  });

  test('every picture description of the old story is kept, by the library picture it describes', () => {
    const { pictureAlts } = convertStrangerCase(story);
    const saved = read(lang === 'he' ? STRANGER_PATHS.altsHe : STRANGER_PATHS.altsAr) as Record<
      string,
      string
    >;
    expect(saved).toEqual(pictureAlts);
    expect(Object.values(saved).sort()).toEqual(Object.values(story.images).sort());
  });

  test('has the six links, each with its question for QueenB, and the two general hints', () => {
    expect(phoneCase.connections).toHaveLength(6);
    expect(phoneCase.connections.map(({ question }) => question)).toEqual(
      story.pairs.map(({ a }) => story.hints.byPair[a]),
    );
    expect(phoneCase.fallbackHints).toEqual({ otherPair: story.hints.otherPair, noPair: story.hints.noPair });
    expect(phoneCase.connections.map(({ answer, wrong }) => [answer, ...wrong])).toEqual(
      story.pairs.map(({ answer, wrong }) => [answer, ...wrong]),
    );
  });

  test('keeps every item that could go on the board: 12 pieces of evidence and 6 distractors', () => {
    const clues = phoneCase.items.filter(({ clue }) => clue === true);
    const used = new Set(phoneCase.connections.flatMap(({ a, b }) => [a, b]));
    expect(clues).toHaveLength(18);
    expect(clues.filter(({ id }) => used.has(id))).toHaveLength(12);
    /* Distractors link to nothing: the advice says so, and it is how the old story meant them */
    expect(
      adviceOfPhoneCase(phoneCase)
        .filter(({ code }) => code === 'unused-clue')
        .map(({ params }) => params.id)
        .sort(),
    ).toEqual(
      clues
        .filter(({ id }) => !used.has(id))
        .map(({ id }) => id)
        .sort(),
    );
  });

  test("keeps the discoveries: Dani's photo checked in the image search, the stories, the draft, the missed call", () => {
    const byId = new Map(phoneCase.items.map((item) => [item.id, item]));
    expect(byId.get('stolen')).toMatchObject({
      app: 'image-search',
      type: 'match',
      of: 'dani-photo',
      clue: true,
    });
    expect(byId.get('dani-photo')).toMatchObject({ app: 'pixo', type: 'profile', picture: 'gamer-headset' });
    expect(phoneCase.items.filter(({ type }) => type === 'story')).toHaveLength(3);
    expect(phoneCase.items.filter(({ searchable }) => searchable === true)).toHaveLength(3);
    expect(byId.get('draft')).toMatchObject({ type: 'draft', threadId: 'mom' });
    expect(
      phoneCase.items.filter(({ type, direction }) => type === 'call' && direction === 'missed'),
    ).toHaveLength(2);
  });

  test("is still a valid case without any of Noa's presentation: the home screen, the chats' looks, the end", () => {
    const plain: Record<string, unknown> = {
      ...structuredClone(phoneCase),
      phone: undefined,
      fallbackHints: undefined,
      endTitle: undefined,
    };
    const brief = plain.brief as Record<string, unknown>;
    delete brief.tag;
    delete brief.steps;
    plain.threads = (plain.threads as { id: string; name: string; kind: string }[]).map(
      ({ id, name, kind }) => ({
        id,
        name,
        kind,
      }),
    );
    plain.notebooks = (plain.notebooks as { id: string; name: string }[]).map(({ id, name }) => ({
      id,
      name,
    }));
    expect(problemsOfPhoneCase(plain)).toEqual([]);
  });

  test('has no item of ordinary life that is a clue', () => {
    for (const { type, clue } of phoneCase.items)
      if (type === 'event' || type === 'setting') expect(clue).toBeUndefined();
  });
});

describe('the two languages', () => {
  test('are the same case: the same IDs everywhere, and only the texts differ', () => {
    expect(translationProblemsV5({ s1: cases.he }, { s1: cases.ar })).toEqual([]);
    expect(cases.ar.items.map(({ id }) => id)).toEqual(cases.he.items.map(({ id }) => id));
    expect(cases.ar.connections.map(({ id }) => id)).toEqual(cases.he.connections.map(({ id }) => id));
  });

  test('are different in their texts: every explanation, question, title and lesson is translated', () => {
    const texts = (value: PhoneCase) => [
      value.brief.title,
      value.lesson,
      ...value.connections.flatMap(({ answer, wrong, question }) => [answer, ...wrong, question ?? '']),
    ];
    const hebrewTexts = new Set(texts(cases.he));
    expect(texts(cases.ar).filter((text) => hebrewTexts.has(text))).toEqual([]);
  });

  test('a translation that changes an ID or a reference is caught', () => {
    const broken = structuredClone(cases.ar);
    const [first] = broken.connections;
    if (!first) throw new Error('no connections');
    first.a = 'dani-photo';
    expect(translationProblemsV5({ s1: cases.he }, { s1: broken }).map(({ path }) => path)).toContain(
      's1.connections.0.a',
    );
  });
});

describe('the IDs of saved boards', () => {
  const map = read(STRANGER_PATHS.savedBoardIds) as Record<string, string>;

  test('every clue has the ID it had on a board before, and it points at the clue now', () => {
    const clueIds = new Set(cases.he.items.filter(({ clue }) => clue === true).map(({ id }) => id));
    expect(Object.keys(map)).toHaveLength(18);
    expect(new Set(Object.values(map))).toEqual(clueIds);
  });

  test('the old IDs are the ones the game used', () => {
    expect(map).toMatchObject({
      'msgs/dani/2/1': 'school-msg',
      'msgs/dani/3/2': 'guilt',
      'pixo/me': 'profile',
      'pixo/dani/photo': 'dani-photo',
      'search/match': 'stolen',
      'instagram/post/0': 'birthday',
      'msgs/mom/draft': 'draft',
    });
  });
});
