import { expect, test } from 'vitest';
import { translationProblems } from '../../src/unit/translation.ts';
import { bully } from '../fixtures/ready-units.ts';

/* A translation of the bully unit: every text changed, the rest as it is (the IDs, the screens, a link's clues and the
   pictures) */
const FIXED = new Set(['id', 'screen', 'a', 'b', 'picture']);
function translated(): Record<string, unknown> {
  const texts = new Map<string, string>();
  const walk = (value: unknown, key: string): unknown => {
    if (typeof value === 'string') {
      if (FIXED.has(key)) return value;
      if (!texts.has(value)) texts.set(value, `ar ${String(texts.size)}`);
      return texts.get(value);
    }
    if (Array.isArray(value)) return value.map((item) => walk(item, key));
    if (value && typeof value === 'object')
      return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, walk(item, name)]));
    return value;
  };
  return { ...(walk(bully(), '') as Record<string, unknown>), lang: 'ar' };
}

test('a translation that changes only the texts and the language is faithful', () => {
  expect(translationProblems(bully(), translated())).toEqual([]);
});

/* Puts value at path in unit; undefined removes the part, or the last item of a list */
function setAt(unit: unknown, path: (string | number)[], value: unknown): void {
  const last = path.at(-1);
  const parent = path
    .slice(0, -1)
    .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], unit);
  if (Array.isArray(parent) && value === undefined) parent.pop();
  else (parent as Record<string | number, unknown>)[last ?? ''] = value;
}

test.each([
  ['a number', ['n'], 99, 'value'],
  ['a flag', ['s2', 'messages', 0, 'flag'], 'yes', 'type'],
  ['a screen', ['s3', 'tricky', 0, 'screen'], 'alerts', 'value'],
  ['a list’s length', ['skills', 0], undefined, 'length'],
  ['the parts of an object', ['s1', 'extra'], 'x', 'keys'],
  ['a text into a number', ['title'], 1, 'type'],
  ['one text two ways', ['s3', 'warnings', 1, 'from'], 'another name', 'repeat'],
] as const)('changing %s is a problem', (_name, path, value, code) => {
  const translation = translated();
  setAt(translation, [...path], value);
  expect(translationProblems(bully(), translation)).toEqual([expect.objectContaining({ code })]);
});
