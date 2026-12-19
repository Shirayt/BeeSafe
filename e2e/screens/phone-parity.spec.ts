// Visual parity of Noa's phone investigation between two builds of the game (run by hand, README "Screens"). It drives the
// page by what a player sees (order of apps, order of items, their text), never by an item's id, so the same file runs
// unchanged against the build before the v5 template and the build after it:
//   baseline tree:  npm run test:screens -- --update-snapshots phone-parity
//   current tree:   npm run test:screens phone-parity
import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';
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
const TEXTS = JSON.parse(await readFile(new URL('./parity-texts.json', import.meta.url), 'utf8')) as Record<
  'he' | 'ar',
  { pairs: Pair[] }
>;

/** The order of the twelve apps on the home screen, the same in both builds */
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

/** Photos come from the team's bucket on the internet: here from a photo on disk, at once */
async function photosFromDisk(page: Page) {
  const photo = await readFile(
    new URL('../../frontend/src/assets/phone-investigation/gallery/moon.webp', import.meta.url),
  );
  await page.route('**/storage/v1/object/public/phone-images/**', (route) =>
    route.fulfill({ body: photo, contentType: 'image/webp' }),
  );
}

async function still(page: Page) {
  await settle(page);
  /* Playwright fast-forwards the finite animations itself when it takes the screenshot */
}

for (const lang of ['he', 'ar'] as const) {
  for (const viewport of VIEWPORTS) {
    test(`phone investigation parity (${lang}, ${viewport.name})`, async ({ page, request }) => {
      test.setTimeout(900_000);
      const shot = async (name: string, options: { settle?: boolean } = {}) => {
        /* Where the page was scrolled to, and so where its sticky bar is drawn, depends on the clicks before */
        await page.evaluate(() => {
          window.scrollTo({ top: 0, behavior: 'instant' });
        });
        /* A mouse left over a button shows its hover, mid-transition: parked in a corner, after the transitions are over */
        await page.mouse.move(0, 0);
        await page.waitForTimeout(Number(process.env.PARITY_WAIT ?? 400));
        if (options.settle !== false) await still(page);
        /* QueenB's floating bee wanders by timers: it is masked, except where she is the thing looked at */
        await expect
          .soft(page)
          .toHaveScreenshot(`parity-${process.env.PARITY_TAG ?? ''}${lang}-${viewport.name}-${name}.png`, {
            fullPage: true,
            /* The same machine draws both builds: not one pixel of leeway, unlike the default */
            maxDiffPixels: 0,
            threshold: 0,
            mask: options.settle === false ? [] : [page.locator('.bd')],
          });
      };
      /* The answers' order and QueenB's closing line are chosen by chance: the same in both builds */
      await page.addInitScript(() => {
        Math.random = () => 0.42;
      });
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await photosFromDisk(page);
      const player = await newPlayer(page, request);
      await STAGE_1.setUp(player);
      await page.goto(`${STAGE_1.path}${lang === 'he' ? '' : `?lang=${lang}`}`);

      /** Opens an app from the home screen, and in it the n-th item that opens (a thread, profile, photo, note) */
      const openApp = async (app: number, arg?: number) => {
        await page.locator('#homeBtn').click();
        await page.locator('.apps [data-go]').nth(app).click();
        if (arg !== undefined) await page.locator('#view [data-arg]').nth(arg).click();
      };
      const argsIn = async (app: number) => {
        await openApp(app);
        return page.locator('#view [data-arg]').count();
      };
      /** Finds an item by its text in an app (and in what opens in it), and collects it */
      const collect = async (half: Half) => {
        const app = APPS.indexOf(half.app);
        expect(app).toBeGreaterThanOrEqual(0);
        const mine = (): Locator => page.locator('#view [data-item]').filter({ hasText: half.text }).first();
        await openApp(app);
        if (!(await mine().isVisible())) {
          const count = await page.locator('#view [data-arg]').count();
          for (let arg = 0; arg < count; arg++) {
            await openApp(app, arg);
            if (await mine().isVisible()) break;
          }
        }
        await mine().locator('[data-collect]').click({ timeout: 8000 });
        await expect(page.locator('.fly')).toHaveCount(0);
      };
      /* A link takes its two cards off the board, so the two being worked on are the only ones: in the order collected */
      const link = async () => {
        await expect(page.locator('#cards .evidence')).toHaveCount(2);
        await page.locator('#cards .evidence [data-connect]').nth(0).click();
        await page.locator('#cards .evidence [data-connect]').nth(1).click();
        await still(page);
      };

      /* ---- The brief and the home screen ---- */
      await page.locator('#brief .qbb svg').waitFor();
      await shot('01-brief');
      await page.locator('#startBtn').click();
      await expect(page.locator('.home .apps')).toBeVisible();
      await expect(page.locator('.apps [data-go]')).toHaveCount(APPS.length);
      await shot('02-home');
      if (process.env.PARITY_HOME_ONLY) return;

      /* ---- Every app, and everything that opens in it ---- */
      for (const [app, name] of process.env.PARITY_QUICK ? [] : APPS.entries()) {
        const count = await argsIn(app);
        await shot(`app-${String(app).padStart(2, '0')}-${name}`);
        for (let arg = 0; arg < count; arg++) {
          await openApp(app, arg);
          await shot(`app-${String(app).padStart(2, '0')}-${name}-${String(arg).padStart(2, '0')}`);
        }
      }
      /* The image search after a scan, and the missed calls */
      await openApp(APPS.indexOf('image-search'));
      const scans = page.locator('#view [data-scan]');
      for (let scan = 0; scan < (await scans.count()); scan++) {
        await openApp(APPS.indexOf('image-search'));
        await scans.nth(scan).click();
        await shot(`search-scan-${String(scan)}`);
      }
      await openApp(APPS.indexOf('calls'));
      const tabs = page.locator('.call-tabs button');
      if ((await tabs.count()) > 1) {
        await tabs.nth(1).click();
        await shot('calls-second-tab');
      }

      /* ---- Collecting, the board, the link editor ---- */
      const { pairs } = TEXTS[lang];
      const first = pairs[0];
      if (!first) throw new Error('no pairs');
      await collect(first.a);
      await shot('collected-one-item');
      await collect(first.b);
      await openApp(0, 0);
      await shot('board-two-cards');
      await link();
      await shot('link-editor');
      /* settle() hides QueenB's timed bubble: for this one screenshot it is shown */
      await page.evaluate(() => {
        document.querySelectorAll('style').forEach((style) => {
          if (style.textContent.includes('.bd-say')) style.remove();
        });
      });
      await page.locator('#hintBtn').click();
      await expect(page.locator('.bd-say')).toBeVisible();
      await shot('queenb-hint-with-card-picked', { settle: false });

      /* The wrong explanations, then the right one */
      const options = page.locator('.link-option');
      await options.last().click();
      await shot('link-editor-option-chosen');
      await page.locator('.link-option').filter({ hasText: first.answer }).locator('input').check();
      await page.locator('#linkEditor [type="submit"]').click();
      await expect(page.locator('#links .linked')).toHaveCount(1);
      await shot('first-link-found');

      for (const pair of pairs.slice(1)) {
        await collect(pair.a);
        await collect(pair.b);
        await openApp(0, 0);
        await link();
        await page.locator('.link-option').filter({ hasText: pair.answer }).locator('input').check();
        await page.locator('#linkEditor [type="submit"]').click();
      }
      await expect(page.locator('#reveal')).toBeVisible();
      /* The unlock dialog opens a moment after the end appears */
      await expect(page.getByRole('dialog')).toBeVisible();
      await shot('ending-with-dialog');
      const later = page.getByRole('dialog').locator('button').last();
      if (await later.isVisible()) await later.click();
      await shot('ending');
      /* The board with all three links */
      /* The button for the board is only there on a narrow screen: on a wide one the board is beside the phone */
      const boardButton = page.locator('#boardBtn');
      if (await boardButton.isVisible()) await boardButton.click();
      await shot('board-after-case');
      await player.update({});
    });
  }
}
