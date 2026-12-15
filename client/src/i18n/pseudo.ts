/* The test language (en-XA, see languages.ts), as the old site made it (legacy/js/shared/i18n.js) */

// prettier-ignore
const PSEUDO_LETTERS: Record<string, string> = {
  א: 'a', ב: 'b', ג: 'g', ד: 'd', ה: 'h', ו: 'v', ז: 'z', ח: 'ĥ', ט: 'ŧ', י: 'y', כ: 'k', ך: 'k',
  ל: 'l', מ: 'm', ם: 'm', נ: 'n', ן: 'n', ס: 's', ע: 'ā', פ: 'p', ף: 'f', צ: 'ç', ץ: 'ç', ק: 'q',
  ר: 'r', ש: 'š', ת: 'ţ',
};
const HEBREW = /[\u0590-\u05FF]/;
/* {{values}} and $t(...) stay as they are, since i18next fills them */
const PLACEHOLDER = /(\{\{[^}]*\}\}|\$t\([^)]*\))/;

/** One text in the test language: no niqqud, Latin letters, 30% longer, inside [ ] */
export function pseudoText(text: string): string {
  const body = text
    .split(PLACEHOLDER)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .replace(/[\u0591-\u05C7]/g, '')
            .replace(/[\u05D0-\u05EA]/g, (char) => PSEUDO_LETTERS[char] ?? char),
    )
    .join('');
  return `[${body}${'~'.repeat(Math.ceil(body.length * 0.3))}]`;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Object.prototype.toString.call(value) === '[object Object]';

/**
 * Replaces every string with Hebrew in it, at any depth of arrays and plain objects. Every other value (IDs,
 * numbers, colours) stays. The result has the same shape, so it has the same type
 */
export function pseudoLocalize<T>(value: T): T {
  if (typeof value === 'string') return (HEBREW.test(value) ? pseudoText(value) : value) as T;
  if (Array.isArray(value)) return value.map((item: unknown) => pseudoLocalize(item)) as T;
  if (isPlainObject(value))
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, pseudoLocalize(item)])) as T;
  return value;
}
