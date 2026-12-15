// Stage 4 under Playwright's paused clock: the game moves only when the test runs the clock, so its frames are the
// same on every run.
import { expect, type Locator, type Page } from '@playwright/test';

/** Moves a paused clock on, a little at a time, until `locator` shows: the new app loads its data with timers */
export async function untilShown(page: Page, locator: Locator) {
  for (let step = 0; step < 200 && !(await locator.isVisible()); step++) await page.clock.runFor(50);
  await expect(locator).toBeVisible();
}

/**
 * Where the friend appears when the time to collect is over, with chance fixed at .42: the same point in each of the
 * game's 40 tries. The arena's measures as in swarm-game.ts (and the old stage-4.js)
 */
export async function friendSpot(page: Page): Promise<{ x: number; y: number }> {
  const arena = await page.locator('#arena').boundingBox();
  if (!arena) throw new Error('No arena');
  const { width, height } = arena;
  const u = Math.max(320, Math.min(720, Math.min(width, height)));
  const friend = 1.25 * Math.min(70, Math.max(46, u * 0.11));
  const bottom = width < 520 ? 96 : 64;
  const top = 52;
  return {
    x: arena.x + friend + 0.42 * (width - 2 * friend),
    y: arena.y + top + friend + 0.42 * (height - top - bottom - friend * 1.4),
  };
}
