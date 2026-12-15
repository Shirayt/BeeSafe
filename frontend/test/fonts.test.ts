// A font family is often split into files by alphabet (unicode-range): one for Hebrew, one for Latin. Chrome joins
// those files into one font only when their font-weight descriptors are the same. A Latin file declared as "300 900"
// next to Hebrew files declared as 400, 500… makes the Hebrew fall back to a system font, with no error. So every
// alphabet of a family is declared for the same weights.
import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { cssFiles } from './css-files.ts';

const FONTS = new URL('../src/assets/fonts/', import.meta.url);

/** Every @font-face rule of the app */
const faces = cssFiles.flatMap(({ name, url, text }) =>
  [...text.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body = '']) => {
    const value = (property: string) =>
      new RegExp(`${property}:\\s*([^;]+);`).exec(body)?.[1]?.replace(/\s+/g, ' ').trim();
    return {
      css: name,
      family: (value('font-family') ?? '').replace(/['"]/g, ''),
      weight: value('font-weight') ?? '400',
      range: value('unicode-range') ?? 'all',
      file: new URL(/url\(['"]?([^'")]+)/.exec(body)?.[1] ?? '', url),
    };
  }),
);

test('every font file exists, and its family has a licence next to it', () => {
  expect(faces.length).toBeGreaterThan(0);
  for (const { css, family, file } of faces) {
    expect(existsSync(file), `${css}: ${file.pathname}`).toBe(true);
    const licence = new URL(`${family.toLowerCase().replace(/ /g, '-')}.LICENSE`, FONTS);
    expect(existsSync(licence), `the licence of ${family}`).toBe(true);
  }
});

test('every alphabet of a font family is declared for the same weights', () => {
  for (const family of new Set(faces.map((face) => face.family))) {
    const ofFamily = faces.filter((face) => face.family === family);
    const weights = [...new Set(ofFamily.map(({ range }) => range))].map((range) =>
      ofFamily
        .filter((face) => face.range === range)
        .map(({ weight }) => weight)
        .sort()
        .join(', '),
    );
    expect(new Set(weights).size, `${family}: ${weights.join(' | ')}`).toBe(1);
  }
});
