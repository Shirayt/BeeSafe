import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { usePageStyles } from './use-page-styles.ts';

const FIRST = ['.a { color: red }', '.b { color: blue }'] as const;
const SECOND = ['.c { color: green }'] as const;

function Page({ sheets }: { sheets: readonly string[] }) {
  usePageStyles(sheets);
  return null;
}

const inHead = () =>
  [...document.head.querySelectorAll('style[data-page-style]')].map((style) => style.textContent);

test('a page’s sheets are in <head>, in order, while it is shown, and only its own', () => {
  const { rerender, unmount } = render(<Page sheets={FIRST} />);
  expect(inHead()).toEqual([...FIRST]);
  rerender(<Page sheets={SECOND} />);
  expect(inHead()).toEqual([...SECOND]);
  unmount();
  expect(inHead()).toEqual([]);
});
