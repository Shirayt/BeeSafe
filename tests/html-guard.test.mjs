// Guards for the HTML pages: structure only. Styles are in css/, code is in js/ (README, "Adding a page").
// Keeping code and styles out of the HTML is what lets the site have a strict Content Security Policy
// later, without 'unsafe-inline'.
// Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HTML_FILES, read } from '../scripts/i18n-source.mjs';

const withoutHtmlComments = (file) => read(file).replace(/<!--[\s\S]*?-->/g, '');

/** Every match of pattern in the HTML pages, as "file:line: text" */
function findInPages(pattern) {
  return HTML_FILES.flatMap((file) =>
    withoutHtmlComments(file)
      .split('\n')
      .flatMap((line, i) =>
        [...line.matchAll(pattern)].map((match) => `${file}:${i + 1}: ${match[0].slice(0, 60)}`),
      ),
  );
}

test('no inline scripts: every <script> loads a file (src)', () => {
  const scripts = findInPages(/<script\b[^>]*>/gi).filter((found) => !/\bsrc=/i.test(found));
  assert.deepEqual(scripts, [], 'move the code to js/pages/ or js/shared/');
});

test('no <style> blocks: styles are in css/', () => {
  assert.deepEqual(findInPages(/<style\b/gi), [], 'move the styles to css/pages/<page>.css');
});

test('no style attributes: a class in the page CSS instead', () => {
  assert.deepEqual(findInPages(/\sstyle\s*=/gi), [], 'add a class to the page CSS');
});

test('no event handler attributes (onclick=...): scripts add listeners', () => {
  assert.deepEqual(findInPages(/\son[a-z]+\s*=/gi), [], 'use addEventListener in the page script');
});

test('every resource is part of the site: no fonts, scripts or styles from other servers', () => {
  assert.deepEqual(
    findInPages(/\s(?:src|href)\s*=\s*["']?(?:https?:)?\/\/[^"'\s>]*/gi),
    [],
    'put the file in assets/ (fonts in assets/fonts/)',
  );
});
