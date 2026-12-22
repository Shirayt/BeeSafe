/**
 * A ready-made unit in another language is the same unit, with its texts translated: the games read their rules
 * from it (which message is a red flag, which clue goes with which, how many actions help), and a student's saved
 * progress points at its parts by their place. So a translation keeps everything but the texts exactly as the
 * original has it.
 */

/** Strings that are not texts: they stay as the original has them */
const FIXED_STRINGS: ReadonlySet<string> = new Set(['id', 'screen']);

/**
 * The strings of a version 5 unit that are not texts: IDs and references (to threads, posts, photos, clues,
 * warnings), the catalog's names (app, type, picture, kinds), and the numbers the phone writes as it is (a date,
 * a time). Only texts change in a translation
 */
export const FIXED_STRINGS_V5: ReadonlySet<string> = new Set([
  'id',
  'screen',
  's1.items.app',
  's1.phone.apps.app',
  'type',
  'a',
  'b',
  'threadId',
  'postId',
  'of',
  'ref',
  'picture',
  'kind',
  'direction',
  'world',
  'friendGender',
  'notebookId',
  'isoDate',
  'color',
  'clock',
  'today',
  'date',
  'time',
]);
/** The language the translation is in: it differs by design */
const OWN_LANGUAGE = 'lang';

export type TranslationProblemCode = 'type' | 'keys' | 'length' | 'value' | 'repeat';

export interface TranslationProblem {
  /** Where, as `s2.messages.3.flag`; '' for the whole unit */
  path: string;
  code: TranslationProblemCode;
}

const kindOf = (value: unknown): string =>
  Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;

/**
 * What in `translation` does not keep `original`'s shape: a part added or missing, a list of another length, a
 * number, flag, ID or screen changed. And one more rule, for the games that compare texts (a sign's name shown on
 * several messages, a chat's name): two texts that are the same in the original are the same in the translation.
 * An empty list = a faithful translation
 */
export function translationProblems(
  original: unknown,
  translation: unknown,
  fixedStrings: ReadonlySet<string> = FIXED_STRINGS,
): TranslationProblem[] {
  const found: TranslationProblem[] = [];
  const translated = new Map<string, string>();

  const walk = (a: unknown, b: unknown, path: string, key: string): void => {
    if (kindOf(a) !== kindOf(b)) {
      found.push({ path, code: 'type' });
      return;
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) {
        found.push({ path, code: 'length' });
        return;
      }
      a.forEach((item, i) => {
        walk(item, b[i], path ? `${path}.${String(i)}` : String(i), key);
      });
      return;
    }
    if (kindOf(a) === 'object') {
      const left = a as Record<string, unknown>;
      const right = b as Record<string, unknown>;
      const keys = Object.keys(left).sort();
      if (keys.join() !== Object.keys(right).sort().join()) {
        found.push({ path, code: 'keys' });
        return;
      }
      for (const name of keys) {
        if (path === '' && name === OWN_LANGUAGE) continue;
        walk(left[name], right[name], path ? `${path}.${name}` : name, name);
      }
      return;
    }
    // A phone item's app is a catalog ID. Time Machine uses localized app labels.
    const field = path.replace(/\.\d+(?=\.|$)/g, '');
    if (
      typeof a === 'string' &&
      typeof b === 'string' &&
      !fixedStrings.has(key) &&
      !fixedStrings.has(field)
    ) {
      const before = translated.get(a);
      if (before === undefined) translated.set(a, b);
      else if (before !== b) found.push({ path, code: 'repeat' });
      return;
    }
    if (a !== b) found.push({ path, code: 'value' });
  };

  walk(original, translation, '', '');
  return found;
}
