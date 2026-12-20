// "The missing package", the second investigation, looked at for empty screens, missing content and broken layouts. It
// plays the unit "missing-package" by its address, as a player would (the server sends the case with the unit); the
// screenshots go to the folder in SECOND_CASE_OUT, for a person to look at, and the checks below fail on what a
// person would call broken:
//   SECOND_CASE_OUT=<folder> npm run test:screens -- phone-second-case
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { newPlayer } from '../support/player.ts';
import { STAGE_1 } from '../support/scenarios.ts';
import { settle } from '../support/settle.ts';

interface Half {
  app: string;
  text: string;
}
interface Pair {
  a: Half;
  b: Half;
  answer: string;
}
const TEXTS = JSON.parse(await readFile(new URL('./second-texts.json', import.meta.url), 'utf8')) as Record<
  'he' | 'ar',
  { pairs: Pair[] }
>;
const OUT = process.env.SECOND_CASE_OUT;
const PATH = '/units/missing-package/stages/1';
const APPS = [
  'messages',
  'pixo',
  'gallery',
  'image-search',
  'notes',
  'browser',
  'screen-time',
  'settings',
  'instagram',
  'mail',
  'calls',
  'calendar',
];
const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

async function photosFromDisk(page: Page) {
  const photo = await readFile(
    new URL('../../frontend/src/assets/phone-investigation/gallery/moon.webp', import.meta.url),
  );
  await page.route('**/storage/v1/object/public/phone-images/**', (route) =>
    route.fulfill({ body: photo, contentType: 'image/webp' }),
  );
}

for (const lang of ['he', 'ar'] as const) {
  for (const viewport of VIEWPORTS) {
    test(`second case (${lang}, ${viewport.name})`, async ({ page, request }) => {
      test.skip(OUT === undefined, 'SECOND_CASE_OUT is not set');
      test.setTimeout(900_000);
      const problems: string[] = [];
      await page.addInitScript(() => {
        Math.random = () => 0.42;
      });
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await photosFromDisk(page);
      const player = await newPlayer(page, request);
      await STAGE_1.setUp(player);
      await page.goto(`${PATH}${lang === 'he' ? '' : `?lang=${lang}`}`);

      /** What a person would call broken on the screen now: sideways scrolling, a broken picture, nothing to read */
      const inspect = async (name: string, mustHaveContent = true) => {
        await settle(page);
        const found = await page.evaluate(() => {
          const view = document.querySelector('#view');
          const root = document.documentElement;
          const bad: string[] = [];
          if (root.scrollWidth > root.clientWidth) bad.push('the page scrolls sideways');
          if (view && view.scrollWidth > view.clientWidth + 1)
            bad.push("the phone's screen scrolls sideways");
          for (const image of document.images)
            if (image.complete && image.naturalWidth === 0)
              bad.push('a broken picture: ' + image.src.slice(-40));
          const bar = view?.querySelector('.app-bar');
          if (view && !view.querySelector('.home') && bar) {
            const content =
              view.textContent.trim().length -
              bar.textContent.trim().length +
              [...view.querySelectorAll('img, svg')].filter((each) => !bar.contains(each)).length;
            if (content <= 0) bad.push('nothing below the title');
          }
          return bad;
        });
        for (const bad of found) problems.push(`${name}: ${bad}`);
        if (mustHaveContent) expect.soft(found, name).toEqual([]);
        if (OUT)
          await page.screenshot({
            path: `${OUT}/${lang}-${viewport.name}-${name}.png`,
            fullPage: true,
          });
      };

      const openApp = async (app: number, arg?: number) => {
        await page.locator('#homeBtn').click();
        await page.locator('.apps [data-go]').nth(app).click();
        if (arg !== undefined) await page.locator('#view [data-arg]').nth(arg).click();
      };
      /* An item is found by its text, or by the title of the screen it is on (a photo shows only its picture) */
      const collect = async (half: Half) => {
        const app = APPS.indexOf(half.app);
        const byText = () => page.locator('#view [data-item]').filter({ hasText: half.text }).first();
        const byTitle = () =>
          page.locator('#view .app-bar').filter({ hasText: half.text.replace(/^[^:]*: /, '') });
        const here = async () => (await byText().isVisible()) || (await byTitle().isVisible());
        await openApp(app);
        if (!(await here())) {
          const count = await page.locator('#view [data-arg]').count();
          for (let arg = 0; arg < count; arg++) {
            await openApp(app, arg);
            if (await here()) break;
          }
        }
        const item = (await byText().isVisible()) ? byText() : page.locator('#view [data-item]').first();
        await item.locator('[data-collect]').click({ timeout: 8000 });
        await expect(page.locator('.fly')).toHaveCount(0);
      };

      await page.locator('#brief .qbb svg').waitFor();
      await inspect('01-brief');
      await page.locator('#startBtn').click();
      await expect(page.locator('.apps [data-go]')).toHaveCount(APPS.length);
      await inspect('02-home');
      for (const [app, name] of APPS.entries()) {
        await openApp(app);
        await inspect(`app-${String(app).padStart(2, '0')}-${name}`);
        const count = await page.locator('#view [data-arg]').count();
        for (let arg = 0; arg < count; arg++) {
          await openApp(app, arg);
          await inspect(`app-${String(app).padStart(2, '0')}-${name}-${String(arg).padStart(2, '0')}`);
        }
      }

      /* All five links, one after the other */
      for (const [index, pair] of TEXTS[lang].pairs.entries()) {
        await collect(pair.a);
        await collect(pair.b);
        await openApp(0);
        await expect(page.locator('#cards .evidence')).toHaveCount(2);
        await page.locator('#cards .evidence [data-connect]').nth(0).click();
        await page.locator('#cards .evidence [data-connect]').nth(1).click();
        await inspect(`link-${String(index)}-question`);
        await page.locator('.link-option').filter({ hasText: pair.answer }).locator('input').check();
        await page.locator('#linkEditor [type="submit"]').click();
        await expect(page.locator('#links .linked')).toHaveCount(index + 1);
        /* A link may unlock a reward (the case solved, a piece of QueenB's closet at an XP): its dialog opens a moment
           after, and is put away as a player would, to go on */
        const dialog = page.getByRole('dialog');
        const opened = await dialog
          .waitFor({ timeout: 4000 })
          .then(() => true)
          .catch(() => false);
        if (opened) {
          await inspect(`reward-after-link-${String(index)}`);
          await dialog.locator('button').last().click();
          await expect(dialog).toBeHidden();
        }
      }
      await expect(page.locator('#reveal')).toBeVisible();
      await inspect('end');
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }
}
