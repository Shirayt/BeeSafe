// The pictures of stage 1 for the unit "stranger" (art.tsx, app-icons.tsx) against ART, DANI_PHOTO, artSvg() and
// ICONS in legacy/js/pages/stage-1.js. Those live inside the old page's script, so their source is cut out of it
// and run on its own: they only build strings. Deleted with legacy/ (phase 8).
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import type { CaseAppId, CaseArtName } from '../src/content/types.ts';
import { APP_ICONS } from '../src/pages/stage/stage-1/app-icons.tsx';
import { CaseArt, DaniPhoto } from '../src/pages/stage/stage-1/art.tsx';
import { svgTree } from './svg-tree.ts';

const source = readFileSync(new URL('../../legacy/js/pages/stage-1.js', import.meta.url), 'utf8');

/** The code from `start` to the brace that closes the first one after it */
function cut(start: string): string {
  const from = source.indexOf(start);
  expect(from, start).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = source.indexOf('{', from); i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}' && --depth === 0) return source.slice(from, i + 1);
  }
  throw new Error(`No end for ${start}`);
}

/** The statement from `start` to its semicolon at the end of a line */
function cutStatement(start: string): string {
  const from = source.indexOf(start);
  expect(from, start).toBeGreaterThan(-1);
  return source.slice(from, source.indexOf(';\n', from) + 1);
}

const legacy = runInNewContext(
  [
    `${cut('const ICONS = {')};`,
    `${cut('const ART = {')};`,
    cutStatement('const DANI_PHOTO ='),
    'let gradientCount = 0;',
    cut('function artSvg(name) {'),
    '({ ICONS, ART, DANI_PHOTO, artSvg })',
  ].join('\n'),
) as {
  ICONS: Record<CaseAppId, string>;
  ART: Record<CaseArtName, unknown>;
  DANI_PHOTO: string;
  artSvg: (name: CaseArtName) => string;
};

/* The old page marked each picture with its name, to read it back from the screen; the new one knows it */
const withoutName = (markup: string) => markup.replace(/ data-visual="[^"]*"/, '');

test('every drawing of the gallery is drawn as the old page drew it', () => {
  const names = Object.keys(legacy.ART) as CaseArtName[];
  expect(names).toHaveLength(11);
  for (const name of names)
    expect(svgTree(renderToStaticMarkup(<CaseArt name={name} />)), name).toEqual(
      svgTree(withoutName(legacy.artSvg(name))),
    );
});

test('Dani’s photo', () => {
  expect(svgTree(renderToStaticMarkup(<DaniPhoto />))).toEqual(svgTree(withoutName(legacy.DANI_PHOTO)));
});

test('every app’s icon: a drawing, or the same emoji', () => {
  expect(Object.keys(APP_ICONS).sort()).toEqual(Object.keys(legacy.ICONS).sort());
  for (const [id, icon] of Object.entries(APP_ICONS)) {
    const original = legacy.ICONS[id as CaseAppId];
    if (typeof icon === 'string') expect(icon, id).toBe(original);
    else expect(svgTree(renderToStaticMarkup(<>{icon}</>)), id).toEqual(svgTree(original));
  }
});
