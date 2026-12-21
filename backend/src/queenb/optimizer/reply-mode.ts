/**
 * What kind of reply a message needs, from what it asks (classify.ts) and how it is built. The mode decides two
 * things together: which context is sent (prompt.ts), and what QueenB is told to do with it (safety/instructions.ts).
 * Before it, every message was answered as a question about the game: a question about online safety got the
 * stage's instructions and hints, and she answered with them ("open another app") instead of with what was asked.
 *
 * - `game_help`: help with the stage, without its answer (stuck, asks for the answer, names a text the game shows)
 * - `game_rules`: how the stage is played
 * - `progress`, `app`: where the player is, what they finished; the app itself
 * - `safety_knowledge`: a question about online safety in general: answered as such, not through the game
 * - `definition`: what a word or an idea means: explained, with an example
 * - `personal_concern`: the student tells of someone doing something to them, and it is not clear whether it
 *   happens in the game or in real life. Understood first, then asked about, never answered with the game.
 *   Clear disclosures never get here: the safety check answered them before (safety/safety.ts)
 * - `general`: none of these
 *
 * Like the intents, this chooses what to send and how to answer, and is never a safety check.
 */
import { contentWords, hasAny, isOne, quotesAnItem, startsOf, type Scope } from './classify.ts';
import type { Intent } from './keywords.ts';
import { wordsOf } from './normalize.ts';

export const REPLY_MODES = [
  'game_help',
  'game_rules',
  'progress',
  'app',
  'safety_knowledge',
  'definition',
  'personal_concern',
  'general',
] as const;
export type ReplyMode = (typeof REPLY_MODES)[number];

/** The intents of a question about the stage itself */
const GAME: ReadonlySet<Intent> = new Set(['answer_seeking', 'stuck', 'rules', 'about_item']);
/** How near the start a question of meaning opens: "שו يعني…", "طيب شو يعني…" */
const MEANING_REACH = 2;

/**
 * A statement that someone does something to the student: someone, and a word saying it is to or about them
 * ("احدهم يكذب علي", "מישהו כל הזמן כותב לי", "حدا بضايقني"). Not a question of how or what ("איך יודעים אם מישהו
 * משקר לי?" asks to learn): only "why" may open it ("למה הוא מציק לי?")
 */
export function tellsOfSomeone(message: string): boolean {
  const words = wordsOf(message);
  if (!hasAny(words, 'someone')) return false;
  const toMe = startsOf(words, 'toMe').length > 0 || words.some(isObjectSuffixed);
  if (!toMe) return false;
  const asks = words.slice(0, 2).some((word) => isOne(word, 'mechanics') || isOne(word, 'selectors'));
  return !asks || (isOne(words[0], 'why') && !hasAny(words, 'should'));
}

/**
 * An Arabic verb in the present with "me" as its object: بضايقني, يهددني, بيبعتلي. Not يعني, whose ني is its own:
 * a present prefix, at least two letters of the verb, then ني or لي
 */
const isObjectSuffixed = (word: string): boolean => /^[وف]?(?:بي|ب|ي|ت|عم)[ء-ي]{2,}(?:ني|لي)$/u.test(word);

/** Whether the message asks what something means, near its start */
export const asksMeaning = (words: readonly string[]): boolean =>
  startsOf(words, 'meaning').some((at) => at <= MEANING_REACH);

/**
 * The reply mode of a message, from its intents (the first decides) and its words. `intent` is the optimizer's
 * (prompt.ts): its first intent, `about_item` or `general`
 */
export function replyModeOf(message: string, intents: readonly Intent[], scope: Scope): ReplyMode {
  const words = wordsOf(message);
  const first = intents[0] ?? 'general';
  /* Asking for the answer of the stage outranks everything: the hints, never the answer */
  if (intents.includes('answer_seeking')) return 'game_help';
  const game = intents.some(
    (intent) => intent === 'stuck' || intent === 'rules' || intent === 'progress' || intent === 'app',
  );
  if (!game && tellsOfSomeone(message)) return 'personal_concern';
  const quotes = quotesAnItem(contentWords(message), scope);
  /* What a word means, also a word of the game: the text it names is sent with it (prompt.ts) */
  if (asksMeaning(words)) return 'definition';
  const safety = intents.includes('safety_topic');
  /* "What do I do if someone sends me a link?" asks about online safety, whatever its "what do I do"; so does any
     question about it outside a stage, where there is no game to be stuck in */
  if (safety && !quotes && (hasAny(words, 'indirect') || !scope.inStage)) return 'safety_knowledge';
  if (first === 'safety_topic') return 'safety_knowledge';
  if (first === 'rules') return 'game_rules';
  if (first === 'progress') return 'progress';
  if (first === 'app') return 'app';
  /* A text of the game named, and nothing else understood: about that text, when it is named by more than a word */
  if (first === 'about_item') return quotes ? 'game_help' : 'general';
  if (GAME.has(first)) return 'game_help';
  return 'general';
}
