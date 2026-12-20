import { expect, type Locator, type Page } from '@playwright/test';
import { openMap, playWorld } from './kingdom.ts';
import { friendSpot, untilShown } from './swarm.ts';

export async function playPhone(page: Page) {
  await page.getByRole('button', { name: 'פתחי את הטלפון' }).click();
  for (const app of ['chat', 'group', 'alerts']) {
    await page.locator(`[data-app="${app}"]`).click();
    for (const clue of await page.locator('[data-clue]').all()) await clue.click();
    await page.locator('[data-home]').click();
  }
  await expect(page.locator('#reveal')).toBeVisible();
}

/** Finish the Bee Kingdom with the browser fixture, then save through the regular summary UI. */
export async function playKingdom(page: Page) {
  await page.goto('/units/bully/stages/2?test-kingdom');
  await expect(page.locator('html')).toHaveAttribute('data-kingdom-driver', 'ready');
  const shown = await openMap(page);
  await playWorld(page, shown, 0, 2000);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('beesafe:test-reach-hive'));
  });
  await page.getByRole('button', { name: 'לסיכום השלב' }).click();
  await page.clock.runFor(700);
}

/** Step the game's clock until a timed transition appears, without real-time waits. */
async function advanceTo(page: Page, control: Locator) {
  for (let step = 0; step < 100 && !(await control.isVisible()); step++) {
    await page.clock.runFor(2000);
  }
  await expect(control).toBeVisible();
}

export async function playTimeMachine(page: Page) {
  await page.goto('/units/bully/stages/3');
  for (const name of [
    'להדליק את המכונה',
    'כן, אני אעזור ▸',
    'הבא ▸',
    'הבא ▸',
    'הבנתי, מתחילים ▸',
    'הבנתי, לגלגל ▸',
    '◀◀ אחורה',
    'לסיכום ▸',
  ]) {
    const button = page.getByRole('button', { name, exact: true });
    await advanceTo(page, button);
    await button.click();
    /* The dial of time turns back a day at a time, until the past sends the signs */
    while (name === '◀◀ אחורה' && (await button.isVisible())) {
      await button.click();
      await page.clock.runFor(700);
    }
  }
  await page.clock.runFor(1000);
}

export async function playSwarm(page: Page) {
  await page.goto('/units/bully/stages/4');
  const start = page.getByRole('button', { name: 'לעוף עם QueenB' });
  await untilShown(page, start);
  await start.click();
  const ready = page.getByRole('dialog', { name: 'מוכנה?' });
  await untilShown(page, ready);
  await ready.getByRole('button', { name: 'לעוף!' }).click();
  await page.clock.runFor(81_000);
  await expect(page.locator('#honeyBtn')).toBeHidden();
  const friend = await friendSpot(page);
  await page.mouse.click(friend.x, friend.y);
  await page.clock.runFor(8000);
}
