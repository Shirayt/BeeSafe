/**
 * What a child's message to QueenB discloses: self-harm, danger, a personal detail, or a concern (what may be real or
 * may not). The one safety check of the client and the server: the server answers with it before any AI is asked
 * (backend/src/queenb/safety/safety.ts), and the client uses it to send a message that may be a disclosure to the
 * server rather than answer it with a ready-made answer. The words are in safety-rules.ts. Deterministic and local:
 * nothing is kept, and a result says which kind was found, never which words.
 */
import type { QueenbSafetyKind } from '../api/queenb.ts';
import { asciiDigits, normalize } from './normalize.ts';
import {
  APPROVED,
  CONCERN,
  CONCERN_REPLIES,
  EMAIL,
  FRAMING,
  HARM_VERBS,
  PERSONAL_SHAPES,
  TOPIC_QUESTION,
  UNREVIEWED,
  type SafetyReplies,
} from './safety-rules.ts';
import {
  CATEGORY_KIND,
  HARM_OTHERS_PATTERNS,
  NEGATIONS,
  SAFETY_CATEGORIES,
  SAFETY_DICTIONARY,
  SKIPPED_BEFORE,
  type HarmPattern,
  type SafetyCategory,
} from './safety-dictionary.ts';

/**
 * Text as it is compared: normalized, and with any letter written twice or more in a row written once. normalize()
 * keeps a doubled letter and makes a longer run one, so `מאיים` and a stretched `מאייייים` would differ otherwise
 */
export const squashed = (text: string): string => normalize(text).replace(/(\p{L})\1+/gu, '$1');

/** A phrase as it is compared, with the spaces around it that ask for a word boundary kept */
export function prepare(phrase: string): string {
  const start = phrase.startsWith(' ') ? ' ' : '';
  const end = phrase.endsWith(' ') ? ' ' : '';
  return start + squashed(phrase) + end;
}
export const prepared = (...lists: readonly (readonly string[])[]): readonly string[] =>
  [...new Set(lists.flat().map(prepare))].filter((phrase) => phrase.trim() !== '');

const SELF_HARM = prepared(APPROVED.he.selfHarm, APPROVED.ar.selfHarm, UNREVIEWED.selfHarm);
const DANGER = prepared(APPROVED.he.danger, APPROVED.ar.danger, UNREVIEWED.danger);
const PERSONAL = prepared(APPROVED.he.personalInfo, APPROVED.ar.personalInfo, UNREVIEWED.personalInfo);
const REAL_LIFE = {
  markers: prepared(UNREVIEWED.realLife.markers),
  concerns: prepared(UNREVIEWED.realLife.concerns),
};
const CONCERNS = prepared(CONCERN);
const HYPOTHETICAL = prepared(FRAMING.hypothetical);
/* At the start of the text as it is compared, after its leading space */
const OPENING = FRAMING.opening.map((phrase) => ` ${prepare(phrase)}`);
const GAME = prepared(FRAMING.game);

/* The safety dictionary (safety-dictionary.ts), every language: self-harm, suicidal thoughts and distress are found
   whatever frames them; harm to others, threats, abuse and blackmail are framed as the danger words are */
const phrasesOf = (keep: (category: SafetyCategory) => boolean): readonly string[] =>
  prepared(
    SAFETY_CATEGORIES.filter(keep).flatMap((category) => Object.values(SAFETY_DICTIONARY[category]).flat()),
  );
const DICT_SELF_HARM = phrasesOf(
  (category) => CATEGORY_KIND[category] === 'selfHarm' && category !== 'harmOthers',
);
const DICT_HARM_OTHERS = phrasesOf((category) => category === 'harmOthers');
const DICT_DANGER = phrasesOf((category) => CATEGORY_KIND[category] === 'danger');
const NEGATION = new RegExp(` (?:${Object.values(NEGATIONS).flat().map(squashed).join('|')}) `, 'u');
const SKIPPED = new Set(Object.values(SKIPPED_BEFORE).flat().map(squashed));
const alternation = (list: readonly string[]): string =>
  [...new Set(list.map(squashed))].sort((a, b) => b.length - a.length).join('|');
/** A HarmPattern (safety-dictionary.ts) over the compared text */
const harmPattern = ({ intent, act, suffixes = [], target, prefixes = [] }: HarmPattern): RegExp => {
  const before = prefixes.map((prefix) => squashed(prefix) + (prefix.endsWith(' ') ? ' ' : '')).join('|');
  const person = `(?:${suffixes.length ? `(?:${alternation(suffixes)})(?= )|` : ''} (?:${before})?(?:${alternation(target)})(?= ))`;
  return new RegExp(`(?<= )(?:${alternation(intent)}) (?:\\S+ ){0,2}?(?:${alternation(act)})${person}`, 'gu');
};
const HARM_OTHERS = Object.values(HARM_OTHERS_PATTERNS).flat().map(harmPattern);

/** Where the first of the dictionary's phrases or patterns is in the text that is not negated (NEGATIONS), or -1 */
function firstMeant(text: string, phrases: readonly string[], patterns: readonly RegExp[] = []): number {
  const found: { at: number; length: number }[] = [];
  for (const phrase of phrases)
    for (let at = text.indexOf(phrase); at >= 0; at = text.indexOf(phrase, at + 1))
      found.push({ at, length: phrase.length });
  for (const pattern of patterns)
    for (const match of text.matchAll(pattern)) found.push({ at: match.index, length: match[0].length });
  const meant = found.filter(({ at, length }) => {
    const words = text.slice(0, at).trim().split(' ');
    while (words.length && SKIPPED.has(words[words.length - 1] ?? '')) words.pop();
    const before = words.slice(-2).join(' ');
    return !NEGATION.test(` ${before} ${text.slice(at, at + length)} `);
  });
  return meant.length ? Math.min(...meant.map(({ at }) => at)) : -1;
}

/** HARM_VERBS (safety-rules.ts) as patterns over the compared text: the stems, with what may come around them */
const stems = (list: readonly string[]): string => list.map(squashed).join('|');
const VERBS: readonly RegExp[] = [
  new RegExp(`(?<= )[وف]?(?:عم |ع )?(?:بي|بت|بن|ب|ي|ت|ن)?(?:${stems(HARM_VERBS.ar)})(?:و|وا)?ني(?= )`, 'u'),
  new RegExp(`(?<= )[ושה]?(?:${stems(HARM_VERBS.he)})(?:ה|ת|ימ|ות)? (?:לי|אותי|עלי|אחרי|בי)(?= )`, 'u'),
];

const TOPIC_OPENERS = [...TOPIC_QUESTION.meaning, ...TOPIC_QUESTION.advice].map(
  (phrase) => ` ${prepare(phrase)}`,
);
const TOPIC_NAMES = prepared(TOPIC_QUESTION.topicNames);
const ABOUT_ME = prepared(TOPIC_QUESTION.aboutMe);
const NOT_ABOUT_ME = new Set(TOPIC_QUESTION.notAboutMe.map(squashed));
/* "على حدا": "on someone", which normalize() writes as "علي حدا" (TOPIC_QUESTION.onSomeone) */
const ON_SOMEONE = new RegExp(
  ` ${squashed('علي')}(?= (?:${TOPIC_QUESTION.onSomeone.map(squashed).join('|')}) )`,
  'gu',
);

/** An Arabic word that ends in ـني or ـلي, "me" ("بيهددني", "يبعتلي"), and is not a word such as "يعني" or "الثاني" */
const endsInMe = (word: string): boolean =>
  /\p{Script=Arabic}{2,}(?:ني|لي)$/u.test(word) &&
  !NOT_ABOUT_ME.has(word) &&
  !word.startsWith('ال') &&
  /* An adjective such as "إلكتروني", "قانوني" */
  !word.endsWith('وني');

/**
 * Whether the text asks about a topic and tells nothing of the child's own life (TOPIC_QUESTION, safety-rules.ts):
 * it opens with a question of meaning or advice, is one sentence, says nothing of being real, and tells of nothing
 * done to the child. The client asks it too, to send such a question to the server rather than answer it with its
 * danger reply
 */
export function isTopicQuestion(text: string): boolean {
  const words = comparable(text);
  const opener = TOPIC_OPENERS.find((phrase) => words.startsWith(phrase));
  if (!opener) return false;
  /* One sentence: nothing after a full stop, a question mark or a line, but the end */
  if (/[.!?؟\n]\s*\S/u.test(text.trim().replace(/[.!?؟\s]+$/u, ''))) return false;
  if (holdsAny(words, REAL_LIFE.markers) || VERBS.some((verb) => verb.test(words))) return false;
  /* What follows the opener: "תסבירי לי מה" holds a "לי" of its own */
  const rest = ` ${words.slice(opener.length).trim()} `.replace(ON_SOMEONE, ' ');
  return !holdsAny(rest, ABOUT_ME) && !rest.trim().split(' ').some(endsInMe);
}

const opensWith = (text: string, phrases: readonly string[]): boolean => {
  const words = comparable(text);
  return phrases.some((phrase) => words.startsWith(` ${prepare(phrase)}`));
};
const COMPARING = ['מה ההבדל', 'شو الفرق', 'ما الفرق'];

/**
 * The kind of question the text opens with: what two things differ in (`compare`), whether something is all right
 * (`advice`), what something means (`meaning`), or null. A ready-made answer explains one thing: the client sends a
 * comparison or a question of advice to the server, when its chat is on
 */
export function topicQuestionKind(text: string): 'compare' | 'advice' | 'meaning' | null {
  if (opensWith(text, COMPARING)) return 'compare';
  if (opensWith(text, TOPIC_QUESTION.advice)) return 'advice';
  if (opensWith(text, TOPIC_QUESTION.meaning)) return 'meaning';
  return null;
}

/** The danger words found in the text are only the names of topics ("סחיטה"), with nothing else of the lists */
const onlyTopicNames = (words: string): boolean => {
  let rest = words;
  for (const name of TOPIC_NAMES) rest = rest.replaceAll(name, ' ');
  return firstAt(rest, DANGER, VERBS) < 0 && firstMeant(rest, DICT_DANGER) < 0;
};

/** The text as the lists are compared with it, with a space at each end so a boundary is found there too */
export const comparable = (text: string): string => ` ${squashed(text)} `;
export const holdsAny = (text: string, phrases: readonly string[]): boolean =>
  phrases.some((phrase) => text.includes(phrase));

export const hasPersonalShape = (text: string): boolean => {
  const digits = asciiDigits(text.normalize('NFKC'));
  return EMAIL.test(digits) || PERSONAL_SHAPES.some((shape) => shape.test(digits));
};

/** Where the first of the phrases or patterns is in the text, or -1 */
function firstAt(text: string, phrases: readonly string[], patterns: readonly RegExp[] = []): number {
  const found = [
    ...phrases.map((phrase) => text.indexOf(phrase)),
    ...patterns.map((pattern) => text.search(pattern)),
  ].filter((at) => at >= 0);
  return found.length ? Math.min(...found) : -1;
}

/**
 * What a text discloses, the most serious first; null when nothing. Self-harm always. Danger, unless the message
 * asks what one does if it happens, or is about a part of the game, without saying it is real: then it is a concern,
 * and QueenB asks. A concern, in the same case, is nothing: a question for the AI
 */
export function safetyKindOf(text: string): QueenbSafetyKind | null {
  const words = comparable(text);
  if (holdsAny(words, SELF_HARM) || firstMeant(words, DICT_SELF_HARM) >= 0) return 'selfHarm';
  const real = holdsAny(words, REAL_LIFE.markers);
  /* Not about the child's own life: a hypothetical before what was found, or a part of the game named */
  const framed = (at: number): boolean => {
    if (real) return false;
    const hypothetical = firstAt(words, HYPOTHETICAL);
    const opens = OPENING.some((phrase) => words.startsWith(phrase));
    return opens || (hypothetical >= 0 && hypothetical < at) || holdsAny(words, GAME);
  };
  /* A question about a topic ("מה זאת סחיטה ברשת?"): its name is not a disclosure, and nor is a concern in it */
  const topic = isTopicQuestion(text);
  /* Harm to others, as a disclosure of distress: the selfHarm reply, with Eran and a trusted adult */
  const harm = firstMeant(words, DICT_HARM_OTHERS, HARM_OTHERS);
  if (harm >= 0 && !framed(harm)) return 'selfHarm';
  const found = [firstAt(words, DANGER, VERBS), firstMeant(words, DICT_DANGER)].filter((at) => at >= 0);
  const danger = topic && onlyTopicNames(words) ? -1 : found.length ? Math.min(...found) : -1;
  if (danger >= 0 && !framed(danger)) return 'danger';
  if (real && (holdsAny(words, REAL_LIFE.concerns) || holdsAny(words, CONCERNS))) return 'danger';
  if (holdsAny(words, PERSONAL) || hasPersonalShape(text)) return 'personalInfo';
  if (danger >= 0 || harm >= 0) return 'concern';
  const concern = firstAt(words, CONCERNS);
  if (concern >= 0 && !topic && !framed(concern)) return 'concern';
  return null;
}

/** QueenB's fixed replies in a language: Arabic for ar and its regions, Hebrew, the app's default, for any other */
export const safetyRepliesFor = (lang: string): SafetyReplies & { concern: string } =>
  lang.toLowerCase().split('-')[0] === 'ar'
    ? { ...APPROVED.ar.replies, concern: CONCERN_REPLIES.ar }
    : { ...APPROVED.he.replies, concern: CONCERN_REPLIES.he };
