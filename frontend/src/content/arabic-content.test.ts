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
import { beeKingdomOf } from '../test/bee-kingdoms.ts';
import { kingdomPlanFor } from '../pages/stage/bee-kingdom/kingdom-messages.ts';
import { scanMessage } from '../pages/stage/bee-kingdom/lens-scan.ts';
import type { KingdomMessage } from './types.ts';
import { unitIdForTopic } from '../pages/teacher/create-unit/create-unit.ts';
import { ARABIC } from '../i18n/languages.ts';
import { phoneViewOf } from '../test/phone-cases.ts';
import * as ar from './ar/index.ts';
import { contentFor } from './content.ts';
import type { ContentSections } from './types.ts';

/** The Hebrew sections, as the site has them */
const SECTIONS = [
  'stages',
  'queenb',
  'phoneGeneric',
  'phoneFeed',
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
const RENAMED = new Set(['timeMachine.speechLang', 'timeMachine.stopWords']);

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
  /* Every item that can go on the board: an object with `clue`, found wherever the story has it */
  const clueIds = (value: unknown): string[] => {
    if (Array.isArray(value)) return value.flatMap(clueIds);
    if (typeof value !== 'object' || value === null) return [];
    const own = 'clue' in value && value.clue === true && 'id' in value ? [String(value.id)] : [];
    return [...own, ...Object.values(value).flatMap(clueIds)];
  };
  const phoneInvestigation = phoneViewOf('stranger', 'ar');
  expect(phoneInvestigation.pairs).toHaveLength(6);
  const linked = phoneInvestigation.pairs.flatMap(({ a, b }) => [a, b]);
  const ids = clueIds(phoneInvestigation);
  expect(ids).toHaveLength(18);
  expect(new Set(linked)).toHaveProperty('size', 12);
  expect(linked.filter((id) => !ids.includes(id))).toEqual([]);
  expect(ids.filter((id) => !linked.includes(id))).toHaveLength(6);
  expect(clueIds(phoneViewOf('stranger', 'he'))).toEqual(ids);
});

test('the phone investigation’s names and clues agree with each other', () => {
  const story = phoneViewOf('stranger', 'ar');
  const all = JSON.stringify(story);
  for (const hebrewName of ['נועה', 'טליה', 'דני', 'יואב', 'כתר'])
    expect(all, hebrewName).not.toContain(hebrewName);
  /* The school in her profile, in Adam's message and in the photo's description */
  expect(story.myProfile?.detail).toContain('مدرسة التاج');
  expect(story.images['bundled/noa-profile.webp']).toContain('مدرسة التاج');
  const message = (id: string) =>
    story.threads.flatMap(({ days }) => days.flatMap(({ messages }) => messages)).find((m) => m.id === id)
      ?.text;
  expect(message('school-msg')).toContain('التاج');
  /* The birthday: the post's date and Adam's message */
  expect(story.instagram?.posts.find(({ id }) => id === 'birthday')?.detail).toMatch(/^14\.03/);
  expect(message('birthday-msg')).toContain('14 آذار');
  expect(story.calendar?.months[2]).toBe('آذار');
  for (const name of ['ليان', 'سارة', 'آدم', 'عمر', 'أمي']) expect(all, name).toContain(name);
  expect(story.threads.map(({ name }) => name)).toEqual([
    'آدم',
    'سارة',
    'أمي',
    'أفضل صف · ثامن 2',
    'عمر (أخي)',
  ]);
});

test('the lens marks the same number of phrases and names the same number of signs in each Arabic message as in the Hebrew one', () => {
  const lensOf = (lang: 'he' | 'ar', message: KingdomMessage) =>
    scanMessage(message, { impersonationSign: (lang === 'he' ? he : ar).beeKingdom.impersonationSign });
  const kingdom = (lang: 'he' | 'ar') =>
    kingdomPlanFor(beeKingdomOf('stranger', lang), (lang === 'he' ? he : ar).beeKingdom);
  for (const world of [0, 1, 2, 3] as const) {
    const hebrew = kingdom('he').messagesOf(world);
    const arabic = kingdom('ar').messagesOf(world);
    expect(arabic).toHaveLength(hebrew.length);
    hebrew.forEach((message, m) => {
      const other = arabic[m];
      if (!other) throw new Error(`No Arabic message ${String(world)}.${String(m)}`);
      expect(other.flag, `${String(world)}.${String(m)}`).toBe(message.flag);
      const [inHebrew, inArabic] = [lensOf('he', message), lensOf('ar', other)];
      expect(inArabic.parts.filter((part) => part.marked).length, other.text).toBe(
        inHebrew.parts.filter((part) => part.marked).length,
      );
      expect(inArabic.signs, other.text).toHaveLength(inHebrew.signs.length);
    });
  }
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
