// Guards for the interface texts (locales/*.js):
// - every key the code and the HTML use exists in Hebrew, and every Hebrew key is used;
// - every language has the same keys and the same {{values}} as Hebrew;
// - no Hebrew is written in the HTML (in the JavaScript, ESLint checks it: beesafe/no-hardcoded-text).
// Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CODE_FILES,
  HTML_FILES,
  LOCALE_FILES,
  hebrewLinesIn,
  withoutComments,
} from '../scripts/i18n-source.mjs';
import { loadBrowserScripts, plain } from '../scripts/load-browser-scripts.mjs';

const Locales = plain(loadBrowserScripts(LOCALE_FILES).Locales);

/* The files that implement t() and data-i18n, and so pass on keys they are given */
const I18N_CODE = ['js/shared/i18n.js', 'js/shared/page-text.js'];

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

/** { 'map.reset': 'איפוס', ... } */
function flatten(texts, prefix = '') {
  return Object.entries(texts).flatMap(([key, value]) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? flatten(value, `${prefix}${key}.`)
      : [[`${prefix}${key}`, value]],
  );
}
const valuesIn = (text) =>
  [...JSON.stringify(text).matchAll(/\{\{\s*([\w.]+)[^}]*\}\}/g)].map((match) => match[1]).sort();

const hebrewKeys = new Map(
  flatten(Locales.he).map(([key, value]) => [key.replace(PLURAL_SUFFIX, ''), value]),
);

/** Every key in the code: t('key') in JavaScript, data-i18n…="key" in HTML, $t(key) inside texts */
function usedKeys() {
  const used = new Map();
  const add = (key, file) => used.set(key, [...(used.get(key) ?? []), file]);
  for (const file of [...CODE_FILES, ...LOCALE_FILES]) {
    const source = withoutComments(file);
    for (const [, key] of source.matchAll(/\bt(?:Html)?\(\s*'([^']+)'/g)) add(key, file);
    for (const [, key] of source.matchAll(/\bdata-i18n(?:-(?!options)[a-z-]+)?="([^"]+)"/g)) add(key, file);
    for (const [, key] of source.matchAll(/\$t\(([\w.]+)/g)) add(key, file);
  }
  return used;
}

test('every key the code uses exists in Hebrew', () => {
  const missing = [...usedKeys()].filter(([key]) => !hebrewKeys.has(key));
  assert.deepEqual(
    missing.map(([key, files]) => `${key} (${files.join(', ')})`),
    [],
    'add these keys to locales/he.js',
  );
});

test('t() is called with a written key, so the keys can be checked', () => {
  const dynamic = CODE_FILES.filter((file) => !I18N_CODE.includes(file)).flatMap((file) =>
    [...withoutComments(file).matchAll(/\bt(?:Html)?\(\s*(?!['\s])([^,)]{0,40})/g)].map(
      (match) => `${file}: t(${match[1]}`,
    ),
  );
  assert.deepEqual(dynamic, [], "write the key as a string: t('section.key')");
});

test('every Hebrew key is used', () => {
  const used = usedKeys();
  const unused = [...hebrewKeys.keys()].filter((key) => !used.has(key));
  assert.deepEqual(unused, [], 'remove these keys from locales/he.js, or use them');
});

test('every language has the same keys and {{values}} as Hebrew', () => {
  for (const [lang, texts] of Object.entries(Locales)) {
    if (lang === 'he') continue;
    const keys = new Map(flatten(texts).map(([key, value]) => [key.replace(PLURAL_SUFFIX, ''), value]));
    assert.deepEqual(
      [...keys.keys()].sort(),
      [...hebrewKeys.keys()].sort(),
      `${lang}: not the same keys as he`,
    );
    for (const [key, value] of keys)
      assert.deepEqual(
        valuesIn(value),
        valuesIn(hebrewKeys.get(key)),
        `${lang}: ${key} has other {{values}}`,
      );
  }
});

/* A key that ends in Html may have these tags (read with I18n.tHtml, which escapes the values) */
const HTML_KEY = /Html$/;
const ALLOWED_TAGS = /^<\/?(b|strong|i|em|small|br)\s*\/?>$/;

test('texts are plain text; only keys that end in Html have tags, and only simple ones', () => {
  const problems = [];
  for (const [key, value] of hebrewKeys) {
    const tags = JSON.stringify(value).match(/<\/?[a-z][^>]*>/gi) ?? [];
    if (tags.length && !HTML_KEY.test(key)) problems.push(`${key}: tags in a text; name the key …Html`);
    for (const tag of tags) if (!ALLOWED_TAGS.test(tag)) problems.push(`${key}: ${tag} is not allowed`);
  }
  assert.deepEqual(problems, []);
});

test('…Html keys are read with I18n.tHtml, and other keys with I18n.t', () => {
  const wrong = CODE_FILES.flatMap((file) =>
    [...withoutComments(file).matchAll(/\b(t|tHtml)\(\s*'([^']+)'/g)]
      .filter(([, call, key]) => (call === 'tHtml') !== HTML_KEY.test(key))
      .map(([, call, key]) => `${file}: ${call}('${key}')`),
  );
  assert.deepEqual(wrong, []);
});

test('no Hebrew is written in the HTML: pages read it with data-i18n', () => {
  const problems = HTML_FILES.flatMap((file) => hebrewLinesIn(file).map((line) => `${file}: ${line.trim()}`));
  assert.deepEqual(problems, [], 'use data-i18n and add the text to locales/he.js');
});
