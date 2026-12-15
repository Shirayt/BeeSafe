// Compares a page of the new app with the same page of the old site, pixel by pixel (pixelmatch). On a
// difference the test fails and attaches the two screenshots and the difference to its report.
import { writeFile } from 'node:fs/promises';
import { expect, type Page, type TestInfo } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

/** The port Playwright serves legacy/ on (legacy-server.ts) */
export const LEGACY_PORT = 5175;
export const LEGACY_URL = `http://127.0.0.1:${String(LEGACY_PORT)}`;

/* QueenB's bubble comes and goes by timers (a greeting after 0.9 s, for 4.8 s), so it is out of every screenshot, on both
   pages. Her bee and her chat are compared */
const TIMED_BUBBLE = '.bd-say { display: none !important; }';

/** A whole page, still: no animation, no caret, and the fonts and pictures loaded */
export async function screenshot(page: Page): Promise<Buffer> {
  /* QueenB's bee is loaded after the page, so the new app may not have drawn her yet. A page without her waits the
     few seconds out */
  await page
    .locator('.bd .qb')
    .first()
    .waitFor({ timeout: 4000 })
    .catch(() => undefined);
  await page.addStyleTag({ content: TIMED_BUBBLE });
  await page.evaluate(async () => {
    await document.fonts.ready;
    /* A picture that loads late moves what is under it */
    const loading = [...document.images]
      .filter((image) => !image.complete)
      .map(
        (image) =>
          new Promise<void>((done) => {
            image.addEventListener('load', () => {
              done();
            });
            image.addEventListener('error', () => {
              done();
            });
          }),
      );
    await Promise.all(loading);
  });
  return page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' });
}

export interface CompareOptions {
  /** The share of pixels that may differ, for anti-aliasing; 0 = none */
  maxDiffRatio?: number;
}

/** The two screenshots must be the same size and differ in at most `maxDiffRatio` of their pixels */
export async function expectSameAsLegacy(
  testInfo: TestInfo,
  name: string,
  ported: Buffer,
  legacy: Buffer,
  { maxDiffRatio = 0.002 }: CompareOptions = {},
): Promise<void> {
  const a = PNG.sync.read(ported);
  const b = PNG.sync.read(legacy);
  const width = Math.max(a.width, b.width);
  const height = Math.max(a.height, b.height);
  const diff = new PNG({ width, height });
  const sameSize = a.width === b.width && a.height === b.height;
  const differing = sameSize
    ? pixelmatch(a.data, b.data, diff.data, width, height, { threshold: 0.1 })
    : width * height;
  const ratio = differing / (width * height);
  if (!sameSize || ratio > maxDiffRatio) {
    /* Saved in the test's folder of test-results/ and attached to the report */
    const images = { ported, legacy, ...(sameSize && { diff: PNG.sync.write(diff) }) };
    for (const [kind, body] of Object.entries(images)) {
      const path = testInfo.outputPath(`${name}-${kind}.png`);
      await writeFile(path, body);
      await testInfo.attach(`${name}-${kind}`, { path, contentType: 'image/png' });
    }
  }
  expect({ size: `${String(a.width)}x${String(a.height)}` }, `${name}: the same size`).toEqual({
    size: `${String(b.width)}x${String(b.height)}`,
  });
  expect(ratio, `${name}: share of differing pixels`).toBeLessThanOrEqual(maxDiffRatio);
}
