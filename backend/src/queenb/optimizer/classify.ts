/**
 * What a message asks, by fixed rules: no AI. This only chooses what context to send; it is not a safety check.
 *
 * 1. Phrases (keywords.ts), in every language at once. A phrase of one intent after a negation does not count
 *    ("אני לא תקועה", "انا مش عالقة"), unless the phrase is itself negative ("לא מבינה"). Asking for the answer
 *    counts even negated: "I don't want the answer, a hint" gets hints, which is safe.
 * 2. How the message is built (PATTERNS), so that a question is understood without its exact phrase:
 *    - judging: a word that judges, in a question, about something (a pointing word, two answers offered, a text of
 *      the game, or a message of three words or fewer): "זה בסדר?", "هاد منيح؟", "לשבת לידו זה טוב?". Not when it
 *      asks why (to explain) or what happens if (a rule)
 *    - choosing: which / where / what, then within three words a verb of choosing, a target or a judging word
 *    - unable: a negation, then a word of being able (לא קולטת, ما لقيت)
 *    - the rules: how / when / what happens, about a word of the stage's instructions or hints
 * 3. Where it is asked: for the answer only in a stage, where there is one; at the closet, about the app
 * 4. A vague "I don't understand" yields to what it is about (אני לא מבין למה אין לי נקודות: the app)
 * 5. A follow-up (opening like "ומה…", "طيب…", or short with no words of its own after a message that had them)
 *    takes the intents of the last of the player's three last messages that had any, and keeps that message
 */
import type { ChatTurn } from '@beesafe/shared';
import { FOLLOW_UP, INTENTS, KEYWORDS, PATTERNS, STOP_WORDS, type KeywordIntent } from './keywords.ts';
import { hasPhrase, normalize, phraseOf, phraseStarts, stems, wordMatches, wordsOf } from './normalize.ts';

/** What the classifier knows of where the message is asked */
export interface Scope {
  /** In a stage of a game: only there is there an answer to ask for */
  inStage: boolean;
  /** At the closet: a message with no intent is about the app */
  atCloset: boolean;
  /** The texts the stage shows */
  items: readonly string[];
  /** The stage's instructions and hints */
  gameText: readonly string[];
}
/** Where nothing is known: as in a stage, so a question for the answer is never missed */
export const ANY_STAGE: Scope = { inStage: true, atCloset: false, items: [], gameText: [] };

/** What a vague "I don't understand" yields to: what it is about. Not the rules: in a stage, that is being stuck */
const TOPICS: ReadonlySet<KeywordIntent> = new Set(['progress', 'app', 'safety_topic']);
/** A message of this many words or fewer, with no words of its own, may follow up an earlier one */
const SHORT = 4;
/** How many of the player's messages back a follow-up looks for what it follows */
const LOOK_BACK = 3;
/** How far after "which" its verb, target or judging word may be */
const SELECTOR_REACH = 3;
/** How many words a message shares with a text of the game to quote it, when its only safety words are single ones */
const QUOTED = 2;
/** A message of this many words or fewer that judges, in a question, is about what the game shows */
const BARE_JUDGMENT = 3;

type Phrases = string[][];
const phrasesOf = (lists: Record<string, readonly string[]>): Phrases =>
  Object.values(lists)
    .flat()
    .map(phraseOf)
    .filter((words) => words.length > 0);

const INTENT_PHRASES = INTENTS.map((intent) => [intent, phrasesOf(KEYWORDS[intent])] as const);
const FOLLOW_UP_PHRASES = phrasesOf(FOLLOW_UP);
const P = Object.fromEntries(
  Object.entries(PATTERNS).map(([name, lists]) => [name, phrasesOf(lists)]),
) as Record<keyof typeof PATTERNS, Phrases>;

/* ===== Words ===== */

const stopWords = new Set(Object.values(STOP_WORDS).flat().map(normalize));
/** The words of a text that tell what it is about: not common ones, also with a prefix (ומה, وليش) */
export const contentWords = (text: string): string[] =>
  wordsOf(text).filter((word) => !stems(word).some((form) => stopWords.has(form)));

/** Two words of free text as the same word: each without its prefixes, the other with its own (לסוף, בסוף) */
const sameWord = (one: string, other: string): boolean =>
  stems(one).some((form) => wordMatches(other, form)) || stems(other).some((form) => wordMatches(one, form));

/** How many of the message's content words the text has */
export function relevance(messageWords: readonly string[], text: string): number {
  const words = contentWords(text);
  return messageWords.filter((word) => words.some((each) => sameWord(word, each))).length;
}

/*
 * Function words (question words, negations, pointing words) are matched as they are, with a conjunction before them
 * at most (ולמה, وليش), not with the prefixes of a content word: כמה is not כ+מה, בזה is not a pointing word
 */
const FUNCTION_WORDS: ReadonlySet<keyof typeof PATTERNS> = new Set([
  'negators',
  'intensifiers',
  'deictic',
  'alternative',
  'selectors',
  'definition',
  'why',
  'consequence',
  'indirect',
  'mechanics',
  'meaning',
  'toMe',
  'should',
]);
const CONJUNCTION = /^[וوف]/u;
const isFunctionWord = (word: string, keyword: string): boolean =>
  word === keyword || (CONJUNCTION.test(word) && word.slice(1) === keyword);

/** Where in the words a phrase of the class begins */
export function startsOf(words: readonly string[], name: keyof typeof PATTERNS): number[] {
  if (!FUNCTION_WORDS.has(name)) return P[name].flatMap((phrase) => phraseStarts(words, phrase));
  return P[name].flatMap((phrase) =>
    words.flatMap((word, at) =>
      isFunctionWord(word, phrase[0] ?? '') &&
      hasPhrase(words.slice(at + 1, at + phrase.length), phrase.slice(1))
        ? [at]
        : phrase.length === 1 && isFunctionWord(word, phrase[0] ?? '')
          ? [at]
          : [],
    ),
  );
}
export const hasAny = (words: readonly string[], name: keyof typeof PATTERNS): boolean =>
  startsOf(words, name).length > 0;
/** Whether the word is one of the class's words (its phrases of one word) */
export const isOne = (word: string | undefined, name: keyof typeof PATTERNS): boolean =>
  word !== undefined && startsOf([word], name).length > 0;

/** Whether the word at `at` is negated: a negation right before it, or before an intensifier before it */
const negatedAt = (words: readonly string[], at: number): boolean =>
  isOne(words[at - 1], 'negators') ||
  (isOne(words[at - 1], 'intensifiers') && isOne(words[at - 2], 'negators'));

/* ===== The rules ===== */

interface Found {
  intents: Set<KeywordIntent>;
  /** Stuck only by a negative phrase or by being unable, so it yields to what the message is about */
  vagueStuck: boolean;
  /** The safety phrases found, to tell a topic from a text of the game quoted */
  safetyPhrases: Phrases;
}

function byPhrases(words: readonly string[]): Found {
  const intents = new Set<KeywordIntent>();
  let clearStuck = false;
  const safetyPhrases: Phrases = [];
  for (const [intent, phrases] of INTENT_PHRASES)
    for (const phrase of phrases) {
      const negative = isOne(phrase[0], 'negators');
      /* "זה דגל אדום", "اشارة حمرا" ask to judge; after "what is" (מה זה, شو يعني) they ask what a word means */
      const pointing = isOne(phrase[0], 'deictic');
      const defined = (at: number) =>
        (pointing && isOne(words[at - 1], 'selectors')) ||
        (isOne(words[at - 1], 'definition') && isOne(words[at - 2], 'selectors'));
      const counted = phraseStarts(words, phrase).some(
        (at) =>
          !(intent === 'answer_seeking' && defined(at)) &&
          (intent === 'answer_seeking' || negative || !negatedAt(words, at)),
      );
      if (!counted) continue;
      intents.add(intent);
      if (intent === 'stuck' && !negative) clearStuck = true;
      if (intent === 'safety_topic') safetyPhrases.push(phrase);
    }
  return { intents, vagueStuck: intents.has('stuck') && !clearStuck, safetyPhrases };
}

/**
 * A word that judges, a verb of choosing or a target, within reach after "which", "where", "what". Not "what is …"
 * (מה זה דגל אדום?, شو يعني…): that asks what a word means
 */
const chooses = (words: readonly string[]): boolean =>
  startsOf(words, 'selectors').some(
    (at) =>
      !isOne(words[at + 1], 'definition') &&
      (['choose', 'targets', 'evaluative'] as const).some((name) =>
        startsOf(words, name).some((other) => other > at && other - at <= SELECTOR_REACH),
      ),
  );

function judges(message: string, words: readonly string[], scope: Scope): boolean {
  if (isOne(words[0], 'why') || hasAny(words, 'consequence')) return false;
  if (chooses(words)) return true;
  /* Asking to judge is a yes-no question: with a question word (what do I do if someone writes something not nice),
     the judging word describes, and is not what is asked */
  if (hasAny(words, 'selectors') || hasAny(words, 'mechanics')) return false;
  const asks = /[?؟]/u.test(message) || hasAny(words, 'indirect');
  if (!asks) return false;
  /* A decision asked as a yes-no question: "לעצור עליה?", "لازم اوقفها؟". Not whether it can be done (אפשר לעצור?) */
  if (hasAny(words, 'choose') && !hasAny(words, 'modals')) return true;
  /* Or whether this is what the game asks to find: "ההתראה הזאת היא ראיה?", "هاد الاشعار دليل؟" */
  if (hasAny(words, 'deictic') && hasAny(words, 'targets')) return true;
  /* A judging word, but not as the first of a longer message, where it is "well, …" (טוב, אז מה עכשיו) */
  const judging = startsOf(words, 'evaluative').some((at) => at > 0 || words.length <= 2);
  if (!judging) return false;
  const mine = contentWords(message);
  return (
    hasAny(words, 'deictic') ||
    hasAny(words, 'alternative') ||
    mine.length <= BARE_JUDGMENT ||
    scope.items.some((item) => relevance(mine, item) > 0)
  );
}

/** Whether the content words name a text the game shows, by at least QUOTED of them, or all of them when fewer */
export const quotesAnItem = (mine: readonly string[], scope: Scope): boolean =>
  scope.items.some((item) => relevance(mine, item) >= Math.min(QUOTED, mine.length));

/** A negation, then (maybe after an intensifier) a word of being able */
const unable = (words: readonly string[]): boolean =>
  words.some((word, at) => isOne(word, 'ability') && negatedAt(words, at));

/**
 * How, when, what happens: about the stage's instructions or hints, more than about a text the game shows (למה
 * הדבורים עוזבות? is a rule; למה כדאי לשאול אותו בפרטי? is about a text)
 */
export function asksTheRules(words: readonly string[], message: string, scope: Scope): boolean {
  if (!scope.gameText.length || !hasAny(words, 'mechanics')) return false;
  const mine = contentWords(message).filter((word) => !isOne(word, 'mechanics'));
  const rules = relevance(mine, scope.gameText.join(' '));
  return rules > 0 && rules > Math.max(0, ...scope.items.map((item) => relevance(mine, item)));
}

/** The intents of a text by itself, without what came before, in the order of INTENTS but a vague "stuck" last */
export function intentsOf(text: string, scope: Scope = ANY_STAGE): KeywordIntent[] {
  const words = wordsOf(text);
  const { intents, vagueStuck, safetyPhrases } = byPhrases(words);
  const stuckByPhrase = intents.has('stuck');
  if (judges(text, words, scope)) intents.add('answer_seeking');
  if (unable(words) && !intents.has('stuck')) intents.add('stuck');
  /* How the game works, by the words of its guides; not when the message names a topic of online safety, whose words
     a hint may share (كلمة سر in a hint about what is asked for): a phrase of the rules still counts */
  if (asksTheRules(words, text, scope) && !(intents.has('safety_topic') && !intents.has('rules')))
    intents.add('rules');
  /* There is an answer to ask for in a stage only: on the map "זה בטוח לשלוח תמונה?" asks about safety */
  if (!scope.inStage) intents.delete('answer_seeking');
  /* A label of the game quoted (החשבון הלא מוכר) is about that text, not about strangers */
  if (
    scope.inStage &&
    safetyPhrases.length &&
    scope.items.some(
      (item) =>
        safetyPhrases.every((phrase) => hasPhrase(wordsOf(item), phrase)) &&
        (safetyPhrases.some((phrase) => phrase.length > 1) || relevance(contentWords(text), item) >= QUOTED),
    )
  )
    intents.delete('safety_topic');
  const ordered = INTENTS.filter((intent) => intents.has(intent));
  const vague = intents.has('stuck') && (vagueStuck || !stuckByPhrase);
  return vague && ordered.some((intent) => TOPICS.has(intent))
    ? [...ordered.filter((intent) => intent !== 'stuck'), 'stuck']
    : ordered;
}

export interface Classification {
  /** Every intent found: the first is the one that decides */
  intents: KeywordIntent[];
  followUp: boolean;
  /** For a follow-up: the index in the history of the player's message it follows, to keep */
  anchor?: number;
}

const opensLikeOne = (words: readonly string[]): boolean =>
  FOLLOW_UP_PHRASES.some((phrase) => hasPhrase(words.slice(0, phrase.length), phrase));

/** Opens like a follow-up, or is a short question: "ולמה?", "עוד אחד?". Not "הבנתי, תודה" or "חחחח" */
const looksLikeFollowUp = (text: string): boolean => {
  const words = wordsOf(text);
  return opensLikeOne(words) || (words.length <= SHORT && /[?؟]/u.test(text));
};

/** Whether the message names a text the game shows: a short one that does has its own subject */
export const namesAnItem = (message: string, scope: Scope): boolean =>
  scope.items.some((item) => relevance(contentWords(message), item) > 0);

/** What the message asks; `history` is the chat before it, oldest first */
export function classify(
  message: string,
  history: readonly ChatTurn[],
  scope: Scope = ANY_STAGE,
): Classification {
  const words = wordsOf(message);
  const own = intentsOf(message, scope);
  const lastMine = history.findLastIndex((turn) => turn.from === 'me');
  const opens = opensLikeOne(words);
  /* A short answer to a question QueenB just asked ("באמת", "باللعبة") follows what she asked about */
  const last = history.at(-1);
  const answersHer = last?.from === 'queenb' && /[?؟]\s*$/u.test(last.text) && words.length <= SHORT;
  const short =
    !opens && (looksLikeFollowUp(message) || answersHer) && own.length === 0 && !namesAnItem(message, scope);
  const finish = (intents: KeywordIntent[], followUp: boolean, anchor?: number): Classification => {
    const chosen = !intents.length && scope.atCloset ? (['app'] as KeywordIntent[]) : intents;
    return anchor === undefined ? { intents: chosen, followUp } : { intents: chosen, followUp, anchor };
  };
  if (lastMine < 0 || !(opens || short)) return finish(own, false);
  /* What it follows: the player's last message that asked something, back through messages that were follow-ups
     themselves ("אני תקועה" → "וזה?" → "ולמה?"), and no further than a message that closed ("הבנתי, תודה") */
  let anchor: number | undefined;
  let theirs: KeywordIntent[] = [];
  for (let at = lastMine, looked = 0; at >= 0 && looked < LOOK_BACK; at--) {
    const turn = history[at];
    if (turn?.from !== 'me') continue;
    looked++;
    theirs = intentsOf(turn.text, scope);
    if (theirs.length) {
      anchor = at;
      break;
    }
    if (!looksLikeFollowUp(turn.text)) break;
  }
  /* A short question follows up only what asked something; one that opens like a follow-up, or answers her question,
     is one anyway */
  if (!opens && !answersHer && anchor === undefined) return finish(own, false);
  return finish(own.length === 0 && anchor !== undefined ? theirs : own, true, anchor ?? lastMine);
}
