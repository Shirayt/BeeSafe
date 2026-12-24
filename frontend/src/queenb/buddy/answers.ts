/**
 * What QueenB answers in the chat, as rules with no React: the safety check, her ready-made answers, the greeting
 * and the hints. These come first: only a message none of them answers may be asked of the server (server-chat.ts).
 * Chance and the hour come in as arguments, so a test decides them.
 */
import {
  isTopicQuestion,
  questionMatcher,
  safetyKindOf,
  topicQuestionKind,
  type StageNumber,
} from '@beesafe/shared';
import type { QueenBLines } from '../../content/types.ts';
import type { StageLines } from '../../pages/stage/kit/stage-lines.ts';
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

/**
 * Where a reply came from: `safety`, one of her safety replies (here or the server's); `concern`, the server's
 * reply to what may be real or may not, which asks the child back; `ready`, a ready-made answer; `none`, her line
 * for a question she has no answer to; `server`, the chat on the server
 */
export type ReplySource = 'safety' | 'concern' | 'ready' | 'none' | 'server';

export interface Reply {
  text: string;
  expression: Expression;
  /** A reply about being hurt or afraid: marked, with the ways to get help */
  safe: boolean;
  /** Both lines, the one that fits the message first, so a child who needs one is never left without the other */
  calls: readonly Call[];
  /** At once, as a safety reply is; a ready-made answer waits a moment, as if she were typing */
  immediate: boolean;
  source: ReplySource;
}

export interface ReplyContext {
  /** Her lines in the language of the page */
  lines: QueenBLines;
  words: SafetyWords;
  /** The next hint of the stage, when she is in one with hints */
  nextHint: () => string | undefined;
}

/**
 * What QueenB answers to a message: the safety replies first, then her answers about herself (whole questions
 * only), then the first ready-made answer that matches
 */
/* Her answers about herself, as the shared matcher takes them: made once for each language's lines */
const ABOUT = new WeakMap<
  QueenBLines['about'],
  (message: string) => QueenBLines['about'][number] | undefined
>();
function aboutOf(lines: QueenBLines) {
  const known = ABOUT.get(lines.about);
  if (known) return known;
  const match = questionMatcher(
    Object.fromEntries(lines.about.map(({ questions }, i) => [String(i), questions])),
  );
  const find = (message: string) => {
    const found = match(message);
    return found ? lines.about[Number(found.kind)] : undefined;
  };
  ABOUT.set(lines.about, find);
  return find;
}

/* The shared check (safety-dictionary.ts), for what her own lists miss: its red replies only, so a disclosure
   still gets one when the server is off or does not answer */
function redKindOf(message: string): SafetyKind | null {
  const kind = safetyKindOf(message);
  return kind === 'selfHarm' || kind === 'danger' ? kind : null;
}

export function replyTo(message: string, { lines, words, nextHint }: ReplyContext): Reply {
  const kind = safetyKind(message, words) ?? redKindOf(message);
  if (kind === 'selfHarm')
    return {
      text: lines.safety.selfHarm.reply,
      expression: 'sad',
      safe: true,
      calls: ['eran', 'hotline'],
      immediate: true,
      source: 'safety',
    };
  if (kind === 'danger')
    return {
      text: lines.safety.danger.reply,
      expression: 'sad',
      safe: true,
      calls: ['hotline', 'eran'],
      immediate: true,
      source: 'safety',
    };
  if (kind === 'personalInfo')
    return {
      text: lines.safety.personalInfo.reply,
      expression: 'think',
      safe: false,
      calls: [],
      immediate: true,
      source: 'safety',
    };
  const about = aboutOf(lines)(message);
  if (about)
    return {
      text: about.answer,
      expression: 'happy',
      safe: false,
      calls: [],
      immediate: false,
      source: 'ready',
    };
  const found = lines.answers.find(({ pattern }) => pattern.test(message));
  const text = !found
    ? lines.noAnswer
    : found.useStageHint
      ? (nextHint() ?? lines.noStageHint)
      : (found.answer ?? lines.noAnswer);
  return {
    text,
    expression: 'happy',
    safe: false,
    calls: [],
    immediate: false,
    source: found ? 'ready' : 'none',
  };
}

/**
 * Why the server answers a message before her own reply could, when its chat is on; null when her own reply stands.
 * - `disclosure`: the shared safety check (@beesafe/shared) finds what her own reviewed lists do not;
 * - `topic`: her danger reply would answer a question about a topic ("מה זאת סחיטה ברשת?"), which the shared
 *   check knows is not a disclosure (isTopicQuestion). If the server gives no reply, her danger reply is given;
 * - `partial`: a ready-made answer explains one thing, and the message asks for a comparison ("מה ההבדל בין
 *   חסימה לדיווח?"), whether something is all right, or about two of her topics at once.
 * Her answers about herself and the stage's hints are never skipped
 */
export function serverFirst(
  message: string,
  { lines, words }: Pick<ReplyContext, 'lines' | 'words'>,
): 'disclosure' | 'topic' | 'partial' | null {
  const own = safetyKind(message, words);
  const shared = safetyKindOf(message);
  if (own) return own === 'danger' && shared === null && isTopicQuestion(message) ? 'topic' : null;
  if (shared !== null) return 'disclosure';
  if (aboutOf(lines)(message)) return null;
  /* The answer replyTo would give: the first that matches. A stage's hint is not skipped */
  const first = lines.answers.find(({ pattern }) => pattern.test(message));
  if (!first || first.useStageHint) return null;
  const found = lines.answers.filter(({ pattern, useStageHint }) => !useStageHint && pattern.test(message));
  const kind = topicQuestionKind(message);
  return found.length > 1 || kind === 'compare' || kind === 'advice' ? 'partial' : null;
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
 * The hints of a stage: the stage's own (`hints` in its data), or the general ones for that stage number in her
 * language
 */
export function hintsFor(
  stageLines: StageLines | undefined,
  stage: StageNumber,
  lines: QueenBLines,
): readonly string[] {
  return stageLines?.hints ?? lines.hints[stage];
}
