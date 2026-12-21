/**
 * Whether a message is one of a few questions, as a child writes it: QueenB's answers about herself (the client's
 * content) and her direct answers from the game (the server's answers/direct-lines.ts). Deterministic and
 * conservative: a message is a question only when it is the question and nothing more. When unsure, it is not, and
 * the message goes on to the AI.
 *
 * A question is written as a line of words, each a set of alternatives:
 *   "איך משחקים [בזה|בו]": a word, `a|b` one of them, `[a|b]` one of them or none.
 * Each word is compared as written after normalize (normalize.ts), and with a letter typed twice as once (אייך), but
 * without the prefixes and endings the optimizer's matching adds: here an ending changes the question ("شو هدفه?",
 * his goal, is not "شو الهدف?"), so every form a question takes is written in its line.
 *
 * What a match allows besides:
 * - the FILLERS around the question (her name, "please", "now", "here"): the message is tried as written, then
 *   without them, so a line may still hold one ("מה צריך לעשות פה")
 * - a pronoun at the other end: "انتي مين" for "مين انتي", "אני באיזה שלב" for "באיזה שלב אני". Not the Hebrew
 *   "את", which is also the object's marker ("את מי?" is "whom?")
 * - one typing mistake, in one word of 3 letters or more: a letter for one beside it on the keyboard (Hebrew or
 *   Arabic layout), or two letters next to each other swapped. A word of 3 letters is often another word ("مسن",
 *   "אמי"), so it is corrected only with two other words of the question as written
 * A word of negation is never corrected, nor taken out: "איך לא משחקים?" is not "איך משחקים?".
 */
import { normalize } from './normalize.ts';

/** The words of a text, normalized */
export const wordsOf = (text: string): string[] => normalize(text).split(' ').filter(Boolean);

/* A letter twice, not at the start of the word (where it is a prefix and the word's own letter), as once */
export const undouble = (word: string): string =>
  word.slice(0, 1) + word.slice(1).replace(/(\p{L})\1+/gu, '$1');

/** Words around a question that change nothing: her name, "please", "here", "now" */
export const QUESTION_FILLERS: readonly string[] = [
  ...['queenb', 'קווין בי', 'מלכה', 'בבקשה', 'עכשיו', 'פה', 'כאן', 'אז', 'רגע', 'בדיוק', 'היי', 'שוב'],
  ...['كوين بي', 'يا ملكه', 'لو سمحتي', 'من فضلك', 'هلا', 'هلق', 'هلأ', 'هون', 'طيب', 'بالزبط', 'مرحبا'],
];

/** The pronouns that may stand at either end of a question. Not "את": see the top of the file */
const PRONOUNS = new Set(['אני', 'אנחנו', 'אתה', 'انا', 'احنا', 'نحن', 'انتي', 'انت']);

/** Words of negation: never corrected, nor matched by a word that is not one */
const NEGATIONS = new Set([
  'לא',
  'אל',
  'בלי',
  'אין',
  'לאו',
  'لا',
  'مش',
  'مو',
  'ما',
  'بدون',
  'ماني',
  'مانا',
  'مب',
]);

/* ===== The keyboards ===== */

/* The letters of each row of a key, as normalize leaves them: final letters as the others, ة as ه, ى as ي */
const HEBREW_ROWS = ['/׳קראטוןםפ', 'שדגכעיחלךף', 'זסבהנמצתץ'];
/* The keys of لا and of the hamzas (ئ ء ؤ) as ·: a hamza normalizes to another letter (ؤ as و), whose neighbours it
   would take (انتو, "you" plural, would be انتي) */
const ARABIC_ROWS = ['ضصثقفغعهخحجد', 'شسيبلاتنمكط', '···ر·ىةوزظ'];

/** Letters on keys next to each other, in a row or between rows (each row starts half a key on) */
function neighbours(rows: readonly string[]): Map<string, Set<string>> {
  const near = new Map<string, Set<string>>();
  const grid = rows.map((row) => Array.from(row).map((letter) => normalize(letter) || letter));
  const add = (a: string | undefined, b: string | undefined) => {
    if (!a || !b || a === b) return;
    near.set(a, (near.get(a) ?? new Set()).add(b));
    near.set(b, (near.get(b) ?? new Set()).add(a));
  };
  grid.forEach((row, r) => {
    row.forEach((letter, c) => {
      add(letter, row[c + 1]);
      add(letter, grid[r + 1]?.[c - 1]);
      add(letter, grid[r + 1]?.[c]);
    });
  });
  return near;
}
const NEAR = new Map([...neighbours(HEBREW_ROWS), ...neighbours(ARABIC_ROWS)]);

/** Whether `typed` is `word` with one letter for one beside it on the keyboard, or two next letters swapped */
export function isNearTypo(typed: string, word: string): boolean {
  const [a, b] = [Array.from(typed), Array.from(word)];
  if (a.length !== b.length || a.length < 3 || typed === word) return false;
  const diff = a.flatMap((letter, i) => (letter === b[i] ? [] : [i]));
  if (diff.length === 1) {
    const [i = 0] = diff;
    return NEAR.get(b[i] ?? '')?.has(a[i] ?? '') ?? false;
  }
  const [i = 0, j = 0] = diff;
  return diff.length === 2 && j === i + 1 && a[i] === b[j] && a[j] === b[i];
}

/* ===== Questions ===== */

interface Slot {
  words: ReadonlySet<string>;
  optional: boolean;
}

/** A line of a question as its slots: see the top of the file */
function slotsOf(line: string): Slot[] {
  return line
    .trim()
    .split(/\s+/u)
    .map((token) => {
      const optional = token.startsWith('[') && token.endsWith(']');
      const words = (optional ? token.slice(1, -1) : token)
        .split('|')
        .map((word) => wordsOf(word).join(''))
        .filter(Boolean);
      if (words.length === 0) throw new Error(`A question has an empty word: "${line}"`);
      return { words: new Set(words.flatMap((word) => [word, undouble(word)])), optional };
    });
}

const isPronoun = (slot: Slot | undefined): boolean =>
  slot !== undefined && !slot.optional && [...slot.words].every((word) => PRONOUNS.has(word));

/**
 * The line, and the line with its first or last pronoun at the other end: the words that must be there are moved,
 * and the optional ones stay where they are ("באיזה שלב אני [נמצאת]", "אני באיזה שלב [נמצאת]")
 */
function variantsOf(slots: Slot[]): Slot[][] {
  const required = slots.flatMap((slot, i) => (slot.optional ? [] : [i]));
  if (required.length < 2) return [slots];
  const [first = 0, last = 0] = [required[0], required.at(-1)];
  const without = (i: number) => slots.filter((_, j) => j !== i);
  const [atStart, atEnd] = [slots[first], slots[last]];
  if (atEnd && isPronoun(atEnd)) return [slots, [atEnd, ...without(last)]];
  if (atStart && isPronoun(atStart)) return [slots, [...without(first), atStart]];
  return [slots];
}

interface Fit {
  /** Words that are the question's as written */
  exact: number;
  /** The word corrected, if any */
  typo: string | null;
}

/** Whether the words are the slots, from `at` and `slot`, with at most one typing mistake */
function fit(
  words: readonly string[],
  slots: readonly Slot[],
  at = 0,
  slot = 0,
  typo: string | null = null,
): Fit | null {
  if (slot === slots.length) return at === words.length ? { exact: 0, typo } : null;
  const current = slots[slot];
  if (!current) return null;
  const word = words[at];
  if (word !== undefined) {
    if (current.words.has(word) || current.words.has(undouble(word))) {
      const rest = fit(words, slots, at + 1, slot + 1, typo);
      if (rest) return { ...rest, exact: rest.exact + 1 };
    } else if (
      typo === null &&
      !NEGATIONS.has(word) &&
      [...current.words].some((each) => !NEGATIONS.has(each) && isNearTypo(undouble(word), undouble(each)))
    ) {
      const rest = fit(words, slots, at + 1, slot + 1, word);
      if (rest) return rest;
    }
  }
  return current.optional ? fit(words, slots, at, slot + 1, typo) : null;
}

/** A typing mistake is taken in a long word, or in a short one with two words as written beside it */
const trusted = ({ exact, typo }: Fit): boolean =>
  typo === null || Array.from(typo).length >= 4 || exact >= 2;

/** Takes out the fillers, the longest first, wherever they are */
function withoutFillers(words: readonly string[], fillers: readonly string[][]): string[] {
  const kept: string[] = [];
  for (let i = 0; i < words.length;) {
    const filler = fillers.find((each) => each.every((word, j) => words[i + j] === word));
    if (filler) i += filler.length;
    else kept.push(words[i++] ?? '');
  }
  return kept;
}

export interface QuestionMatch<K extends string> {
  kind: K;
  /** The word corrected as a typing mistake, if one was */
  typo: string | null;
}

/**
 * A matcher for the questions of each kind, in one language. A message as written is tried before the message
 * without fillers, a question with no mistake before one with a mistake, and the kinds in their order
 */
export function questionMatcher<K extends string>(
  questions: Readonly<Record<K, readonly string[]>>,
  fillers: readonly string[] = QUESTION_FILLERS,
): (message: string) => QuestionMatch<K> | null {
  const compiled = (Object.entries(questions) as [K, readonly string[]][]).map(([kind, lines]) => ({
    kind,
    variants: lines.flatMap((line) => variantsOf(slotsOf(line))),
  }));
  const fillerWords = fillers.map(wordsOf).filter((words) => words.length > 0);
  fillerWords.sort((a, b) => b.length - a.length);
  return (message) => {
    const asWritten = wordsOf(message);
    const tries = [asWritten, withoutFillers(asWritten, fillerWords)].filter((words) => words.length > 0);
    let typed: QuestionMatch<K> | null = null;
    for (const words of tries)
      for (const { kind, variants } of compiled)
        for (const slots of variants) {
          const found = fit(words, slots);
          if (!found || !trusted(found)) continue;
          if (found.typo === null) return { kind, typo: null };
          typed ??= { kind, typo: found.typo };
        }
    return typed;
  };
}
