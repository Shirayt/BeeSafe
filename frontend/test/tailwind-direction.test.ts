// The site is read right to left in Hebrew and left to right in other languages. As in the CSS
// (css-direction.test.ts), a Tailwind class that sets a side uses the logical one: tw:ms-4 and not tw:ml-4,
// tw:pe-2 and not tw:pr-2, tw:start-0 and not tw:left-0, tw:text-start and not tw:text-left, tw:rounded-s and
// not tw:rounded-l. Every Tailwind class starts with tw: (src/styles/tailwind.css), so the test finds them in
// any string, not only in className. A class that really is fixed to one side says so with MARK on its line.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const MARK = 'כיוון קבוע';
const SRC = new URL('../src/', import.meta.url);

/* ml-, pr-, scroll-ml… · left-4, -right-[2px] · border-l, rounded-tr… · text-left, float-right, clear-left */
const PHYSICAL =
  /^(?:(?:scroll-)?[mp][lr]-|(?:left|right)-|(?:border|rounded)-(?:[lr]|[tb][lr])(?:-|$)|(?:text|float|clear)-(?:left|right)$)/;

/** The tw: classes in a piece of code that set the left or the right side; variants (tw:md:, tw:hover:) included */
export function physicalClasses(source: string): string[] {
  return [...source.matchAll(/(?<![\w-])tw:[^\s"'`}]+/g)]
    .map(([name]) => name)
    .filter((name) => PHYSICAL.test(name.slice(name.lastIndexOf(':') + 1).replace(/^[!-]+/, '')));
}

test('finds the tw: classes fixed to one side, and lets the logical ones and the site classes be', () => {
  expect(
    physicalClasses(
      '<p className="tw:ml-4 tw:md:pr-2 tw:-left-1 tw:text-right tw:rounded-tl-lg tw:border-r ml-4 text-right">',
    ),
  ).toEqual(['tw:ml-4', 'tw:md:pr-2', 'tw:-left-1', 'tw:text-right', 'tw:rounded-tl-lg', 'tw:border-r']);
  expect(
    physicalClasses(
      "clsx('tw:ms-4 tw:pe-2 tw:start-0', open && 'tw:text-start tw:rounded-s tw:border-e tw:mx-2', 'left-pad')",
    ),
  ).toEqual([]);
});

test('a Tailwind class fixed to the left or the right is marked as such', () => {
  const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((name) =>
    /\.tsx?$/.test(name),
  );
  expect(files.length).toBeGreaterThan(20);
  const found = files.flatMap((name) =>
    readFileSync(new URL(name, SRC), 'utf8')
      .split('\n')
      .flatMap((line, i) =>
        line.includes(MARK)
          ? []
          : physicalClasses(line).map((c) => `${name.replaceAll('\\', '/')}:${String(i + 1)}  ${c}`),
      ),
  );
  expect(found).toEqual([]);
});
