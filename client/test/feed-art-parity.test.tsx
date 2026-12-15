// The drawings of stage 1 for the unit "feed" (feed-art.tsx) against art(), pic() and IC in
// legacy/js/pages/stage-1-feed.js. Those live inside the old page's script, so their source is cut out of it and
// run on its own: they only build strings. Deleted with legacy/ (phase 8).
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import type { FeedAppId, FeedArtName } from '../src/content/types.ts';
import { APP_ICONS } from '../src/pages/stage/stage-1-feed/feed-app-icons.tsx';
import { FeedArt, GalleryPicture } from '../src/pages/stage/stage-1-feed/feed-art.tsx';
import { svgTree } from './svg-tree.ts';

const source = readFileSync(new URL('../../legacy/js/pages/stage-1-feed.js', import.meta.url), 'utf8');

/** The code from `start` to the brace or bracket that closes the first one after it */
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

const legacy = runInNewContext(
  `${cut('const IC = {')};${cut('function art(n) {')}${cut('function pic(i) {')}({ IC, art, pic })`,
) as {
  IC: Record<FeedAppId, string>;
  art: (name: FeedArtName) => string;
  pic: (index: number) => string;
};

const ART_NAMES: FeedArtName[] = [
  'desk',
  'deskRaw',
  'beach',
  'beachRaw',
  'bottle',
  'cat',
  'drawing',
  'cake',
  'cakeRaw',
  'coffee',
];

test('every picture of the posts is drawn as the old page drew it', () => {
  for (const name of ART_NAMES)
    expect(svgTree(renderToStaticMarkup(<FeedArt name={name} />)), name).toEqual(svgTree(legacy.art(name)));
});

test('every picture of the gallery, and they repeat after the last', () => {
  for (let index = 0; index < 14; index++)
    expect(svgTree(renderToStaticMarkup(<GalleryPicture index={index} />)), String(index)).toEqual(
      svgTree(legacy.pic(index)),
    );
});

test('every app’s icon', () => {
  for (const [id, icon] of Object.entries(APP_ICONS))
    expect(svgTree(renderToStaticMarkup(<>{icon}</>)), id).toEqual(svgTree(legacy.IC[id as FeedAppId]));
});
