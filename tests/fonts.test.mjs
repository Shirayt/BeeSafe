// The fonts are files in assets/fonts/, declared with @font-face in css/shared/theme.css and in a page's own
// CSS. A family is often split into files by alphabet (unicode-range): one for Hebrew, one for Latin.
// Chrome joins those files into one font only when their font-weight descriptors are the same. A Latin file
// declared as "300 900" next to Hebrew files declared as 400, 500... makes the Hebrew fall back to a system
// font, with no error. So every alphabet of a family is declared for the same weights.
// Run: npm test
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const ROOT = new URL('../', import.meta.url);
const THEME = 'css/shared/theme.css';
const PAGE_CSS = readdirSync(new URL('css/pages', ROOT))
  .filter((name) => name.endsWith('.css'))
  .map((name) => `css/pages/${name}`);

/** The @font-face rules of a CSS file: { file, family, weight, range, url } */
function fontFaces(file) {
  const css = readFileSync(new URL(file, ROOT), 'utf8');
  return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => {
    const value = (name) =>
      body
        .match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]
        .replace(/\s+/g, ' ')
        .trim();
    return {
      file,
      family: value('font-family').replace(/['"]/g, ''),
      weight: value('font-weight') ?? '400',
      range: value('unicode-range') ?? 'all',
      url: body.match(/url\(['"]?([^'")]+)/)[1],
    };
  });
}

test('every font file exists, and its family has a licence in assets/fonts/', () => {
  for (const file of [THEME, ...PAGE_CSS])
    for (const face of fontFaces(file)) {
      const fontFile = new URL(face.url, new URL(file, ROOT));
      assert.ok(existsSync(fontFile), `${file}: ${face.url} does not exist`);
      const licence = new URL(`assets/fonts/${face.family.toLowerCase().replace(/ /g, '-')}.LICENSE`, ROOT);
      assert.ok(existsSync(licence), `${face.family} has no licence file next to its fonts`);
    }
});

test('every alphabet of a font family is declared for the same weights', () => {
  for (const pageCss of PAGE_CSS) {
    /* a page loads theme.css and its own CSS together */
    const weightsByRange = {};
    for (const face of [...fontFaces(THEME), ...fontFaces(pageCss)]) {
      ((weightsByRange[face.family] ??= {})[face.range] ??= new Set()).add(face.weight);
    }
    for (const [family, ranges] of Object.entries(weightsByRange)) {
      const [first, ...others] = Object.values(ranges).map((weights) => [...weights].sort().join(', '));
      for (const weights of others)
        assert.equal(
          weights,
          first,
          `${family} with ${pageCss}: one alphabet is declared for weights ${weights}, another for ${first}`,
        );
    }
  }
});
