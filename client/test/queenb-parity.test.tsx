// <QueenB> against the old drawing, QB.svg() in legacy/js/shared/queenb.js: both draw every item, expression and
// crop, and the two SVG trees must be the same, element by element and attribute by attribute. The tree is
// compared, not the text, so the order of attributes and the white space do not count, and the ids (which each
// side makes its own way) are numbered in the order they appear. Deleted with legacy/ (phase 8).
import { readFileSync } from 'node:fs';
import type { BeeSlot } from '@beesafe/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import {
  browserGlobals,
  I18N_SCRIPTS,
  loadBrowserScripts,
} from '../../legacy/scripts/load-browser-scripts.mjs';
import { CROPS, type CropSlot, type Expression } from '../src/queenb/drawing.ts';
import { CLOSET_ITEMS, DEFAULT_LOOK, SPECIAL_ITEMS, type FullLook } from '../src/queenb/items.ts';
import { QueenB } from '../src/queenb/QueenB.tsx';
import { normalizeCss } from './css.ts';
import { svgTree as tree } from './svg-tree.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

interface LegacyOptions {
  expr?: Expression;
  still?: 1;
  crop?: CropSlot;
  wing?: number;
}

const globals = browserGlobals();
const legacy = loadBrowserScripts([...I18N_SCRIPTS, 'js/shared/queenb.js'], {
  ...globals,
  document: { ...(globals.document as object), createElement: () => ({}), head: { append: () => undefined } },
  /* What queenb.js reads from the page: nothing saved, no progress */
  Utils: { readSaved: () => null, readProgress: () => ({}), save: () => undefined },
  SQU: { STAGE_COUNT: 5 },
}) as {
  QB: {
    svg: (look: Partial<FullLook>, options: LegacyOptions) => string;
    ITEMS: Record<BeeSlot, { id: string; c?: string; grad?: string[]; req?: Record<string, number> }[]>;
    DEFAULT_LOOK: FullLook;
  };
};

function expectSameDrawing(look: Partial<FullLook>, options: LegacyOptions = {}) {
  const drawn = renderToStaticMarkup(
    <QueenB
      look={look}
      still={options.still === 1}
      crop={options.crop ?? null}
      {...(options.expr && { expression: options.expr })}
      {...(options.wing !== undefined && { wing: options.wing })}
    />,
  );
  expect(tree(drawn)).toEqual(tree(legacy.QB.svg(look, options)));
}

const EXPRESSIONS: Expression[] = ['happy', 'think', 'sad', 'wink', 'joy'];
const SLOTS = Object.keys(CLOSET_ITEMS) as BeeSlot[];

describe('every item is drawn as the old site drew it', () => {
  for (const slot of SLOTS)
    test(slot, () => {
      for (const { id } of CLOSET_ITEMS[slot]) expectSameDrawing({ [slot]: id }, { still: 1 });
    });
});

test('every expression, with every eye, every lash and the mask', () => {
  for (const expr of EXPRESSIONS) {
    for (const { id: eyes } of CLOSET_ITEMS.eyes)
      for (const { id: lashes } of CLOSET_ITEMS.lashes) expectSameDrawing({ eyes, lashes }, { expr });
    expectSameDrawing({ face: 'mask', lashes: 'long' }, { expr });
  }
});

test('every crop of the closet, and a look with an item in every slot', () => {
  for (const crop of Object.keys(CROPS) as CropSlot[])
    for (const { id } of CLOSET_ITEMS[crop]) expectSameDrawing({ [crop]: id }, { still: 1, crop });
  expectSameDrawing(
    { color: 'rainbow', eyes: 'gem', lashes: 'curly', cheeks: 'swirl', head: 'tiara', face: 'stars' },
    { expr: 'wink' },
  );
  expectSameDrawing({
    wings: 'rainbow',
    color: 'gold',
    neck: 'lei',
    ear: 'drops',
    tips: 'bulbs',
    shoes: 'gold',
  });
});

test('the wings held still at an angle, as the 3D sprite draws them', () => {
  expectSameDrawing({ wings: 'crystal' }, { still: 1, wing: 12 });
  expectSameDrawing({}, { still: 1, wing: -16 });
});

test('the items, their colours and what opens them are the old site’s', () => {
  const mine = Object.fromEntries(
    SLOTS.map((slot) => [
      slot,
      CLOSET_ITEMS[slot].map((item) => ({
        id: item.id,
        ...('color' in item && { c: item.color }),
        ...('gradient' in item && { grad: [...item.gradient] }),
        ...('unlock' in item && {
          req: Object.fromEntries(
            Object.entries(item.unlock).map(([key, value]) => [key === 'certificates' ? 'cert' : key, value]),
          ),
        }),
      })),
    ]),
  );
  const theirs = JSON.parse(JSON.stringify(legacy.QB.ITEMS)) as typeof legacy.QB.ITEMS;
  expect(mine).toEqual(
    Object.fromEntries(
      Object.entries(theirs).map(([slot, items]) => [
        slot,
        items.map(({ id, c, grad, req }) => ({ id, c, grad, req })),
      ]),
    ),
  );
  expect(DEFAULT_LOOK).toEqual({ ...legacy.QB.DEFAULT_LOOK });
  expect(SPECIAL_ITEMS.length).toBe(
    Object.values(theirs)
      .flat()
      .filter((item) => item.req).length,
  );
});

test('the animations are the old site’s CSS, formatted', () => {
  const original = /const css = `([\s\S]*?)`;/.exec(read('../../legacy/js/shared/queenb.js'))?.[1] ?? '';
  expect(original).not.toBe('');
  expect(normalizeCss(read('../src/queenb/queenb.css'))).toBe(normalizeCss(original));
});
