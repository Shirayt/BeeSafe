/**
 * What QueenB answers in the chat, as rules with no React: the safety check, her ready-made answers, the greeting
 * and the hints. There is no AI.
 * Chance and the hour come in as arguments, so a test decides them.
 */
import { isRichUnit, STAGES, type StageKey, type StageNumber, type StoredUnit } from '@beesafe/shared';
import type { QueenBLines } from '../../content/types.ts';
import { stagePageFor } from '../../pages/stage/stage-pages.ts';
import type { Expression } from '../drawing.ts';
import { UNREVIEWED_DANGER_PHRASES } from '../../content/he/safety-words-unreviewed.ts';

/* ===== Safety ===== */

/** What the safety check looks for in the active language and in the reviewed fallback language. */
export interface SafetyWords {
  selfHarm: readonly string[];
  danger: readonly string[];
  personalInfo: readonly RegExp[];
}

export type SafetyKind = 'selfHarm' | 'danger' | 'personalInfo';

export const normalizeSafetyCharacters = (text: string) =>
  text
    .normalize('NFKC')
    .replaceAll(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/gu, '')
    .replaceAll(/[إأآ]/g, 'ا')
    .replaceAll(/ى/g, 'ي');

const normalizeSafetyPhrase = (text: string) =>
  normalizeSafetyCharacters(text)
    .replaceAll(/[،,؛;:.!؟?'"“”‘’()[\]{}-]+/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim();

/** Combines the active content's phrases with the fallback lists so a language switch cannot hide a known risk. */
export function safetyWordsFrom(active: QueenBLines, fallback: QueenBLines = active): SafetyWords {
  const unique = (first: readonly string[], second: readonly string[]) => [...new Set([...first, ...second])];
  return {
    selfHarm: unique(active.safety.selfHarm.words, fallback.safety.selfHarm.words),
    danger: unique(
      [...active.safety.danger.words, ...UNREVIEWED_DANGER_PHRASES],
      fallback.safety.danger.words,
    ),
    personalInfo: [
      ...new Set([...active.safety.personalInfo.patterns, ...fallback.safety.personalInfo.patterns]),
    ],
  };
}

/** Which safety reply a message needs, if any. Self-harm first, then danger, then personal details */
export function safetyKind(message: string, words: SafetyWords): SafetyKind | null {
  const phraseText = normalizeSafetyPhrase(message);
  if (words.selfHarm.some((word) => phraseText.includes(normalizeSafetyPhrase(word)))) return 'selfHarm';
  if (words.danger.some((word) => phraseText.includes(normalizeSafetyPhrase(word)))) return 'danger';
  const personalInfoText = normalizeSafetyCharacters(message).replaceAll(/\s+/g, ' ');
  if (words.personalInfo.some((pattern) => pattern.test(personalInfoText))) return 'personalInfo';
  return null;
}

/** The ways to get help that a safety reply offers as buttons, in the order shown */
export type Call = 'eran' | 'hotline';

/** The number each call dials. The only numbers the chat knows */
export const CALL_NUMBERS: Record<Call, string> = { eran: '1201', hotline: '105' };

/* ===== Answers ===== */

export interface Reply {
  text: string;
  expression: Expression;
  /** A reply about being hurt or afraid: marked, with the ways to get help */
  safe: boolean;
  /** Both lines, the one that fits the message first, so a child who needs one is never left without the other */
  calls: readonly Call[];
  /** At once, as a safety reply is; a ready-made answer waits a moment, as if she were typing */
  immediate: boolean;
}

export interface ReplyContext {
  /** Her lines in the language of the page */
  lines: QueenBLines;
  words: SafetyWords;
  /** The next hint of the stage, when she is in one with hints */
  nextHint: () => string | undefined;
}

/** What QueenB answers to a message: the safety replies first, then the first ready-made answer that matches */
export function replyTo(message: string, { lines, words, nextHint }: ReplyContext): Reply {
  const kind = safetyKind(message, words);
  if (kind === 'selfHarm')
    return {
      text: lines.safety.selfHarm.reply,
      expression: 'sad',
      safe: true,
      calls: ['eran', 'hotline'],
      immediate: true,
    };
  if (kind === 'danger')
    return {
      text: lines.safety.danger.reply,
      expression: 'sad',
      safe: true,
      calls: ['hotline', 'eran'],
      immediate: true,
    };
  if (kind === 'personalInfo')
    return {
      text: lines.safety.personalInfo.reply,
      expression: 'think',
      safe: false,
      calls: [],
      immediate: true,
    };
  const found = lines.answers.find(({ pattern }) => pattern.test(message));
  const text = !found
    ? lines.noAnswer
    : found.useStageHint
      ? (nextHint() ?? lines.noStageHint)
      : (found.answer ?? lines.noAnswer);
  return { text, expression: 'happy', safe: false, calls: [], immediate: false };
}

/** The questions offered under the chat: the stage's, the closet's, or the general ones; after a safety reply, those for it */
export function suggestedQuestions(
  lines: QueenBLines,
  where: 'stage' | 'closet' | 'map',
  afterSafetyReply: boolean,
): readonly string[] {
  const { suggestedQuestions: questions } = lines;
  if (afterSafetyReply) return questions.afterSafetyReply.slice(0, 4);
  const list =
    where === 'stage' ? questions.inStage : where === 'closet' ? questions.closet : questions.other;
  return list.slice(0, 4);
}

/* ===== Greeting ===== */

/** The greeting on entering a page: the hour's, and the streak when she is not in a stage */
export function greetingText(
  lines: QueenBLines,
  { hour, streak, inStage, random }: { hour: number; streak: number; inStage: boolean; random: () => number },
): string {
  const { morning, afternoon, evening, night, inStage: inStageLines, onStreak, other } = lines.greetings;
  const greeting = hour < 12 ? morning : hour < 17 ? afternoon : hour < 21 ? evening : night;
  const options = inStage ? inStageLines : streak >= 3 ? onStreak : other;
  const line = options[Math.floor(random() * options.length)] ?? '';
  return line.replace('{greeting}', greeting).replace('{days}', String(streak));
}

/** After nine at night she says goodnight with a sad face */
export const greetingExpression = (hour: number): Expression => (hour >= 21 ? 'sad' : 'joy');

/* ===== Hints ===== */

/**
 * The hints of a stage: a unit in the template has its own in its stage's content (`s2.hints`), or the general
 * ones; the rich unit's are in her lines, and stage 4's page has its own
 */
export function hintsFor(
  unit: StoredUnit,
  stage: StageNumber,
  lines: QueenBLines,
): readonly string[] | undefined {
  if (isRichUnit(unit)) return stage === 4 ? lines.hints['stage-4'] : lines.hints[stage];
  const own = STAGES.find((each) => each.n === stage);
  /* A unit need not have the content of every stage */
  const content = own && (unit as Partial<Record<StageKey, { hints?: string[] }>>)[own.key];
  if (content?.hints) return content.hints;
  /* Stage 1 in the phone investigation: the general hints of stage 1 send the player to look for suspicious messages,
     and name where they are. There the evidence is not marked, and the task is to connect two pieces of it */
  if (stagePageFor(stage, unit) === 'phone-investigation') return lines.otherUnits.linkHints;
  return lines.otherUnits.hints[stage];
}
