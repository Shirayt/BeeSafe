// SVG markup as a tree, to compare two drawings element by element and attribute by attribute: the order of
// attributes and the white space do not count, and ids (which each side makes its own way) are numbered in the
// order they appear.
import { expect } from 'vitest';

export interface Tree {
  name: string;
  attributes: Record<string, string>;
  children: Tree[];
}

/* Both drawings are SVG with no text, no comments and no entities, so a tag is all there is to read */
const TAG = /<(\/?)([\w:-]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g;
const ATTRIBUTE = /([\w:-]+)="([^"]*)"/g;

/** The SVG as a tree, with its ids numbered in the order they appear */
export function svgTree(markup: string): Tree {
  const ids = [...markup.matchAll(/\sid="([^"]*)"/g)].map((match) => match[1] ?? '');
  const renumber = (value: string) =>
    ids.reduce<string>((result, id, i) => result.replaceAll(`#${id})`, `#id${String(i)})`), value);
  const root: Tree = { name: '', attributes: {}, children: [] };
  const open = [root];
  for (const [, closing, name = '', attributes = '', selfClosing] of markup.matchAll(TAG)) {
    if (closing) {
      open.pop();
      continue;
    }
    const element: Tree = {
      name,
      attributes: Object.fromEntries(
        [...attributes.matchAll(ATTRIBUTE)].map(([, key = '', value = '']): [string, string] => [
          key,
          key === 'id' ? `id${String(ids.indexOf(value))}` : renumber(value),
        ]),
      ),
      children: [],
    };
    open.at(-1)?.children.push(element);
    if (!selfClosing) open.push(element);
  }
  expect(open, 'every tag is closed').toHaveLength(1);
  return root;
}
