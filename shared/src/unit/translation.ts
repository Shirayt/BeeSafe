/**
 * A ready-made unit in another language is the same unit, with its texts translated: the games read their rules
 * from it (which message is a red flag, which clue goes with which, how many actions help), and a student's saved
 * progress points at its parts by their place. So a translation keeps everything but the texts exactly as the
 * original has it.
 */

/** Strings that are not texts: they stay as the original has them. In stage 1: the IDs, a link's clues (a, b) and
    the pictures, which saved boards and the game read */
const FIXED_STRINGS = new Set(['id', 'screen', 'a', 'b', 'picture']);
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
export function translationProblems(original: unknown, translation: unknown): TranslationProblem[] {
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
    if (typeof a === 'string' && typeof b === 'string' && !FIXED_STRINGS.has(key)) {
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
