// The site is read right to left in Hebrew and left to right in other languages, so the CSS uses logical
// properties (margin-inline-start, inset-inline-end, text-align: start...) wherever a side depends on the
// reading direction. A rule that really is fixed to the left or the right (centering with left: 50%, a
// decoration, a switch) says so with the comment  /* כיוון קבוע */  on the same line.
// Stage 3 (pages/student/stage-3.html) keeps its own styles and is not checked here.
// Run: npm test
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const ROOT = new URL('../', import.meta.url);
const MARK = '/* כיוון קבוע */';
const cssFiles = ['css/shared', 'css/pages'].flatMap((dir) =>
  readdirSync(new URL(dir, ROOT))
    .filter((name) => name.endsWith('.css'))
    .map((name) => `${dir}/${name}`),
);
/** [file, line number, line] for every line of every CSS file */
const lines = cssFiles.flatMap((file) =>
  readFileSync(new URL(file, ROOT), 'utf8')
    .split('\n')
    .map((line, i) => [file, i + 1, line]),
);

const PHYSICAL = new RegExp(
  [
    String.raw`(?:^|[\s;{])(?:left|right)\s*:`,
    String.raw`(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)\b`,
    String.raw`border-(?:top|bottom)-(?:left|right)-radius`,
    String.raw`(?:text-align|float|clear)\s*:\s*(?:left|right)\b`,
  ].join('|'),
);

test('a rule fixed to the left or right side is marked as such', () => {
  const unmarked = lines
    .filter(([, , line]) => PHYSICAL.test(line) && !line.includes(MARK))
    .map(([file, n, line]) => `${file}:${n}  ${line.trim()}`);
  assert.deepEqual(unmarked, [], `use a logical property, or add ${MARK} when the side is fixed`);
});

/* margin: 0 8px 0 4px puts 8px on the right in every language. margin-inline: 4px 8px follows the reading
   direction */
test('four-value margin, padding and inset have the same left and right', () => {
  const SHORTHAND = /^\s*(margin|padding|inset|scroll-margin|scroll-padding)\s*:\s*([^;]+);/;
  const uneven = lines
    .filter(([, , line]) => !line.includes(MARK))
    .filter(([, , line]) => {
      const [, , value] = line.match(SHORTHAND) ?? [];
      const parts = value
        ?.replace('!important', '')
        .trim()
        .split(/\s+(?![^(]*\))/);
      return parts?.length === 4 && parts[1] !== parts[3];
    })
    .map(([file, n, line]) => `${file}:${n}  ${line.trim()}`);
  assert.deepEqual(uneven, [], 'use margin-inline / padding-inline / inset-inline with start and end');
});

test('the direction sign for transforms is defined for both reading directions', () => {
  const base = readFileSync(new URL('css/shared/base.css', ROOT), 'utf8');
  assert.match(base, /:root \{\s*--to-end: 1;/);
  assert.match(base, /:root\[dir='rtl'\] \{\s*--to-end: -1;/);
});

test('typed text takes its direction from what is typed, in every page that has its own base rules', () => {
  for (const file of ['css/shared/base.css', 'css/pages/stage-1.css']) {
    const css = readFileSync(new URL(file, ROOT), 'utf8');
    assert.match(css, /textarea \{\s*unicode-bidi: plaintext;/, file);
  }
});
