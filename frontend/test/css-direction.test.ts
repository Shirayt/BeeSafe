// The site is read right to left in Hebrew and left to right in other languages, so the CSS uses logical properties
// (margin-inline-start, inset-inline-end, text-align: start…) wherever a side depends on the reading direction. A
// rule that really is fixed to the left or the right (centering with left: 50%, a decoration, a switch) says so
// with the comment MARK on the same line.
import { expect, test } from 'vitest';
import { cssFiles } from './css-files.ts';

const MARK = '/* כיוון קבוע */';

const lines = cssFiles.flatMap(({ name, text }) =>
  text.split('\n').map((line, i) => ({ place: `${name}:${String(i + 1)}`, line })),
);
const unmarked = lines.filter(({ line }) => !line.includes(MARK));
const show = ({ place, line }: { place: string; line: string }) => `${place}  ${line.trim()}`;

const PHYSICAL = new RegExp(
  [
    String.raw`(?:^|[\s;{])(?:left|right)\s*:`,
    String.raw`(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)\b`,
    String.raw`border-(?:top|bottom)-(?:left|right)-radius`,
    String.raw`(?:text-align|float|clear)\s*:\s*(?:left|right)\b`,
  ].join('|'),
);

test('a rule fixed to the left or the right is marked as such', () => {
  expect(cssFiles.length).toBeGreaterThan(20);
  expect(unmarked.filter(({ line }) => PHYSICAL.test(line)).map(show)).toEqual([]);
});

/* margin: 0 8px 0 4px puts 8px on the right in every language. margin-inline: 4px 8px follows the reading direction */
test('a margin, padding or inset of four values has the same left and right', () => {
  const SHORTHAND = /^\s*(?:margin|padding|inset|scroll-margin|scroll-padding)\s*:\s*([^;]+);/;
  const uneven = unmarked.filter(({ line }) => {
    const parts = SHORTHAND.exec(line)?.[1]
      ?.replace('!important', '')
      .trim()
      .split(/\s+(?![^(]*\))/);
    return parts?.length === 4 && parts[1] !== parts[3];
  });
  expect(uneven.map(show)).toEqual([]);
});

const textOf = (name: string) => cssFiles.find((file) => file.name === name)?.text;

test('the direction sign for transforms is defined for both reading directions', () => {
  expect(textOf('styles/base.css')).toMatch(/:root \{\s*--to-end: 1;/);
  expect(textOf('styles/base.css')).toMatch(/:root\[dir='rtl'\] \{\s*--to-end: -1;/);
});

/* The phone investigation does not load base.css, so it has the rule of its own */
test.each(['styles/base.css', 'pages/stage/phone-investigation/phone-investigation.css'])(
  'typed text takes its direction from what is typed (%s)',
  (name) => {
    expect(textOf(name)).toMatch(/textarea \{\s*unicode-bidi: plaintext;/);
  },
);
