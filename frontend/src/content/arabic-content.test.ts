// The Arabic content (content/ar/) is the Hebrew content translated: the same shape, the same IDs, keys, numbers,
// images and links, so every game plays the same. Only the texts and the characters' names differ
import { expect, test } from 'vitest';
import {
  normalizeSafetyCharacters,
  replyTo,
  safetyKind,
  safetyWordsFrom,
  type ReplyContext,
} from '../queenb/buddy/answers.ts';
import { unitIdForTopic } from '../pages/teacher/create-unit/create-unit.ts';
import { ARABIC } from '../i18n/languages.ts';
import * as ar from './ar/index.ts';
import { contentFor } from './content.ts';
import type { ContentSections } from './types.ts';

/** The Hebrew sections, as the site has them */
const SECTIONS = [
  'stages',
  'queenb',
  'phoneGeneric',
  'phoneFeed',
  'phoneInvestigation',
  'beeKingdom',
  'timeMachine',
  'swarm',
  'certificate',
  'createUnit',
  'dashboard',
] as const satisfies readonly (keyof ContentSections)[];
const he = Object.fromEntries(SECTIONS.map((section) => [section, contentFor(section, 'he').data])) as {
  [S in (typeof SECTIONS)[number]]: ContentSections[S];
};

const HEBREW_LETTER = /[֐-׿]/;
const ARABIC_SECTIONS = Object.keys(ar) as (keyof typeof ar)[];

/* Texts without Hebrew that the translation changes on purpose: user names that carry a character's name, and the
   language the microphone listens in */
const RENAMED = new Set([
  'phoneInvestigation.instagram.account.name',
  'phoneInvestigation.instagram.posts.0.comments.0.from',
  'phoneInvestigation.instagram.posts.0.comments.1.from',
  'phoneInvestigation.instagram.posts.1.comments.0.from',
  'phoneInvestigation.instagram.posts.2.comments.0.from',
  'timeMachine.speechLang',
  'timeMachine.stopWords',
]);

/** Every value of a section by its path ('instagram.posts.0.key'); a list of plain texts counts as one value */
function leaves(value: unknown, path: string, into: Map<string, unknown>): Map<string, unknown> {
  if (value instanceof RegExp || value === null || typeof value !== 'object') into.set(path, value);
  else if (Array.isArray(value) && value.every((item) => typeof item === 'string'))
    into.set(path, value.length === 0 ? [] : value);
  else for (const [key, item] of Object.entries(value)) leaves(item, path ? `${path}.${key}` : key, into);
  return into;
}

test('every section is in Arabic', () => {
  for (const section of SECTIONS) expect(contentFor(section, ARABIC).lang, section).toBe(ARABIC);
});

test('the Arabic content has the Hebrew shape, IDs, keys, numbers, images and links', () => {
  for (const section of ARABIC_SECTIONS) {
    const hebrew = leaves(he[section], section, new Map());
    const arabic = leaves(ar[section], section, new Map());
    expect([...arabic.keys()], section).toEqual([...hebrew.keys()]);
    for (const [path, value] of hebrew) {
      const translated = arabic.get(path);
      if (value instanceof RegExp || RENAMED.has(path)) continue;
      if (path.startsWith('queenb.safety.')) continue;
      /* Her questions about herself are how each language asks, as patterns are: not a translation, nor as many */
      if (/^queenb\.about\.\d+\.questions$/.test(path)) continue;
      if (typeof value === 'string' && HEBREW_LETTER.test(value)) continue;
      if (Array.isArray(value) && value.some((text) => HEBREW_LETTER.test(String(text)))) {
        expect(Array.isArray(translated) && translated.length, path).toBe(value.length);
        continue;
      }
      expect(translated, path).toEqual(value);
    }
  }
});

test('no Hebrew remains in the Arabic content', () => {
  for (const section of ARABIC_SECTIONS)
    for (const [path, value] of leaves(ar[section], section, new Map())) {
      const texts = value instanceof RegExp ? [value.source] : Array.isArray(value) ? value : [value];
      for (const text of texts)
        expect(HEBREW_LETTER.test(String(text)), `${path}: ${String(text)}`).toBe(false);
    }
});

test('Arabic safety phrases are localized, while Hebrew remains a fallback', () => {
  const words = safetyWordsFrom(ar.queenb, he.queenb);
  for (const phrase of ar.queenb.safety.selfHarm.words)
    expect(safetyKind(phrase, words), phrase).toBe('selfHarm');
  for (const phrase of ar.queenb.safety.danger.words)
    expect(safetyKind(phrase, words), phrase).toBe('danger');
  expect(safetyKind(he.queenb.safety.danger.words[0] ?? '', words)).toBe('danger');
});

test('Arabic personal-info patterns are written in their normalized form', () => {
  for (const pattern of ar.queenb.safety.personalInfo.patterns)
    expect(normalizeSafetyCharacters(pattern.source), pattern.toString()).toBe(pattern.source);
});

test('the phone investigation: 6 links, 12 pieces of evidence, 6 distractors, the same as in Hebrew', () => {
  const evidence = (text: unknown) => {
    const found = leaves(text, '', new Map());
    return {
      keys: [...found].filter(([path]) => /(^|\.)key$/.test(path)).map(([, key]) => key),
      distractors: [...found].filter(([path, on]) => /(^|\.)collectible$/.test(path) && on === true).length,
    };
  };
  const { phoneInvestigation } = ar;
  expect(phoneInvestigation.pairs).toHaveLength(6);
  const { keys, distractors } = evidence(phoneInvestigation);
  const linked = phoneInvestigation.pairs.flatMap(({ a, b }) => [a, b]);
  expect(new Set(keys)).toEqual(new Set(linked.filter((key) => key !== 'daniPhoto')));
  expect(new Set(linked)).toHaveProperty('size', 12);
  expect(distractors).toBe(6);
  expect(evidence(phoneInvestigation)).toEqual(evidence(he.phoneInvestigation));
});

test('the phone investigation’s names and clues agree with each other', () => {
  const { phoneInvestigation: story } = ar;
  const all = JSON.stringify(story);
  for (const hebrewName of ['נועה', 'טליה', 'דני', 'יואב', 'כתר'])
    expect(all, hebrewName).not.toContain(hebrewName);
  /* The school in her profile, in Adam's message and in the photo's description */
  expect(story.myProfile.detail).toContain('مدرسة التاج');
  expect(story.images['bundled/noa-profile.webp']).toContain('مدرسة التاج');
  const message = (key: string) =>
    story.threads.flatMap(({ days }) => days.flatMap(({ messages }) => messages)).find((m) => m.key === key)
      ?.text;
  expect(message('schoolMsg')).toContain('التاج');
  /* The birthday: the post's date and Adam's message */
  expect(story.instagram.posts.find(({ key }) => key === 'birthday')?.detail).toMatch(/^14\.03/);
  expect(message('birthdayMsg')).toContain('14 آذار');
  expect(story.calendar.months[2]).toBe('آذار');
  for (const name of ['ليان', 'سارة', 'آدم', 'عمر', 'أمي']) expect(all, name).toContain(name);
  expect(story.threads.map(({ name }) => name)).toEqual([
    'آدم',
    'سارة',
    'أمي',
    'أفضل صف · ثامن 2',
    'عمر (أخي)',
  ]);
});

test('the lens marks the same warning signs in each Arabic message as in the Hebrew one', () => {
  const marks = (kingdom: typeof he.beeKingdom, text: string) =>
    kingdom.warningSigns.flatMap(({ pattern }, i) => (pattern.test(text) ? [i] : []));
  he.beeKingdom.worlds.forEach((world, w) => {
    world.messages.forEach((message, m) => {
      const arabic = ar.beeKingdom.worlds[w]?.messages[m];
      expect(arabic?.flag, `${String(w)}.${String(m)}`).toBe(message.flag);
      expect(marks(ar.beeKingdom, arabic?.text ?? ''), arabic?.text).toEqual(
        marks(he.beeKingdom, message.text),
      );
    });
  });
});

test('every Arabic question QueenB suggests has an answer, as in Hebrew', () => {
  const context = (lines: typeof he.queenb): ReplyContext => ({
    lines,
    words: safetyWordsFrom(he.queenb),
    nextHint: () => 'hint',
  });
  const { suggestedQuestions } = ar.queenb;
  for (const question of Object.values(suggestedQuestions).flat())
    expect(replyTo(question, context(ar.queenb)).text, question).not.toBe(ar.queenb.noAnswer);
});

test('each suggested topic leads to its own ready-made unit, in Arabic as in Hebrew', () => {
  for (const { label, unitId } of ar.createUnit.topics)
    expect(unitIdForTopic(label, ar.createUnit.topics), label).toBe(unitId ?? null);
  for (const { label, unitId } of he.createUnit.topics)
    expect(unitIdForTopic(label, he.createUnit.topics), label).toBe(unitId ?? null);
});

test('the microphone listens in Arabic for words written as the browser writes them, without diacritics', () => {
  expect(ar.timeMachine.speechLang).toBe('ar-IL');
  for (const word of ar.timeMachine.stopWords) expect(word).not.toMatch(/[ً-ْ]/);
  expect(ar.timeMachine.stopWords).toContain('توقف');
});
