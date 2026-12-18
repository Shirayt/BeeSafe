// The interface texts (src/i18n/locales/): none is left over, tags are only where they are read as HTML, and every
// language has the same texts (a partial one: some of them). TypeScript checks the other direction: a key used in
// the code exists.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { PARTIAL_LANGS, SUPPORTED_LANGS } from '../src/i18n/languages.ts';

const SRC = new URL('../src/', import.meta.url);
const LOCALES = new URL('i18n/locales/', SRC);

type Texts = Record<string, unknown>;

/** Every text of a file, by its whole key ('map.title') */
function textsOf(file: string): [key: string, text: string][] {
  const flatten = (texts: Texts, prefix: string): [string, string][] =>
    Object.entries(texts).flatMap(([key, value]) =>
      typeof value === 'string' ? [[prefix + key, value]] : flatten(value as Texts, `${prefix}${key}.`),
    );
  return flatten(JSON.parse(readFileSync(new URL(file, LOCALES), 'utf8')) as Texts, '');
}

/** The key as the code writes it: days_one and days_other are both read with 'days' */
const withoutPlural = (key: string) => key.replace(/_(zero|one|two|few|many|other)$/, '');

const hebrew = textsOf('he.json');

/** The app's code, without its tests and without comments, where a key may be named but is not used */
const code = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && !/^test[\\/]/.test(name))
  .map((name) => readFileSync(new URL(name.replaceAll('\\', '/'), SRC), 'utf8'))
  .map((text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/ .*$/gm, '$1'));

test('every text is used', () => {
  /* A key in quotes; a key built from a value (`dashboard.status.${status}`), where the value is one part of it; and
     a text inside another, $t(key) */
  const written = new Set<string>();
  const built = new Set<string>();
  for (const text of [...code, ...hebrew.map(([, value]) => value)]) {
    for (const [, key = ''] of text.matchAll(/['"(]([a-zA-Z]\w*(?:\.\w+)+)(?=['",)])/g)) written.add(key);
    for (const [, key = ''] of text.matchAll(/`([a-zA-Z]\w*\.(?:[\w.]|\$\{[^`}]*\})*)`/g)) built.add(key);
  }
  const patterns = [...built].map(
    (key) => new RegExp(`^${key.replace(/\$\{[^}]*\}/g, '\\w+').replaceAll('.', '\\.')}$`),
  );
  const unused = hebrew
    .map(([key]) => withoutPlural(key))
    .filter((key) => !written.has(key) && !patterns.some((pattern) => pattern.test(key)));
  expect([...new Set(unused)]).toEqual([]);
});

test('only a text whose key ends in Html has tags, and only simple ones', () => {
  for (const [key, text] of hebrew) {
    const tags = text.match(/<[^>]*>/g) ?? [];
    if (!withoutPlural(key).endsWith('Html')) expect(tags, key).toEqual([]);
    for (const tag of tags) expect(tag, key).toMatch(/^<\/?(b|strong|i|em|small|br)\s*\/?>$/);
  }
});

test('every language has the same texts as Hebrew, with the same {{values}}', () => {
  /** Each key with the values in it. The plural forms differ between languages, so together they count as one text */
  const shape = (texts: [string, string][]) => {
    const values: Record<string, string[]> = {};
    for (const [key, text] of texts) {
      const names = [...text.matchAll(/\{\{\s*(\w+)/g)].map(([, name = '']) => name);
      const name = withoutPlural(key);
      values[name] = [...new Set([...(values[name] ?? []), ...names])].sort();
    }
    return values;
  };
  const hebrewShape = shape(hebrew);
  for (const file of readdirSync(LOCALES)) {
    const texts = shape(textsOf(file));
    if (PARTIAL_LANGS.some((lang) => file === `${lang}.json`)) {
      /* A language that has only some of the texts so far: what it has is in Hebrew too, with the same {{values}} */
      for (const [key, values] of Object.entries(texts))
        expect(values, `${file}: ${key}`).toEqual(hebrewShape[key]);
    } else {
      expect(texts, file).toEqual(hebrewShape);
    }
  }
});

test('a language that has only some of the texts is not offered on the whole site', () => {
  for (const lang of PARTIAL_LANGS) expect(SUPPORTED_LANGS).not.toContain(lang);
});
