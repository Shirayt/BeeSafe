// Stage 2 under Playwright's paused clock. Its game steps from the moment the page shows, on the old site as in
// the new app, so two pages that are run the same time after their brief shows draw the same frame.
import { expect, type Page } from '@playwright/test';

/* QueenB's pictures are made from SVG, which the browser decodes on its own time, not the page's clock */
const PICTURES_MS = 400;

/* How finely the moment the brief shows is found: well under a frame, so both pages step on the same frames */
const BRIEF_STEP_MS = 4;

/** Moves the clock in small steps until the brief shows, and gives the page's time then */
export async function openBrief(page: Page): Promise<number> {
  const brief = page.locator('#brief .qbb svg');
  for (let step = 0; step < 2500 && !(await brief.isVisible()); step++)
    await page.clock.runFor(BRIEF_STEP_MS);
  await expect(brief).toBeVisible();
  return page.evaluate(() => performance.now());
}

/** Runs the clock until `ms` after `since` (the page's time) */
export async function runUntil(page: Page, since: number, ms: number) {
  const now = await page.evaluate(() => performance.now());
  await page.clock.runFor(Math.max(0, Math.round(since + ms - now)));
}

/** From the brief to the world map, `ms` after the brief showed */
export async function openMap(page: Page, ms = 1000): Promise<number> {
  const shown = await openBrief(page);
  await page.waitForTimeout(PICTURES_MS);
  await runUntil(page, shown, ms);
  await page.locator('#go').click();
  await expect(page.locator('.mapbar')).toBeVisible();
  return shown;
}

/** Chooses world `world` (0–3) on the map and plays it, `ms` after the brief showed */
export async function playWorld(page: Page, shown: number, world: number, ms: number) {
  const next = page.locator('#mnext');
  const back = page.locator('#mprev');
  for (let i = 0; i < 4; i++) await back.click();
  for (let i = 0; i < world; i++) await next.click();
  await runUntil(page, shown, ms);
  await page.locator('#play').click();
  await expect(page.locator('#lensBtn')).toBeVisible();
}
