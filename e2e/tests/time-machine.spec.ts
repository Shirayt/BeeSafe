// The time machine (stage 3) with the real server, in a real browser: the brief, QueenB's plea and the tour, a sign
// caught with the hand button, a stop on an ordinary message, the space key, and the screen drawn in PixiJS. The
// whole game, every message and the replay, is played in the page's own tests (TimeMachinePage.test.tsx): here a
// real canvas and a real font make it too slow to play through. The page's clock is paused and run by the test.
import { expect, test, type Page } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

const WEBGL = { tag: '@webgl' };

const STEP_MS = 250;
const FIRST_NORMAL = 'היי! ראיתי אותך בשרת';
const FIRST_SIGN = 'כמה את בת? ומאיזו עיר?';

/** The message on the screen now: the page says it in a text for a screen reader, as the canvas has none */
const onScreen = (page: Page) => page.locator('.visually-hidden[role="status"]');

/** Runs the clock in steps until the screen shows `text`: a message stays for 2.3 s or more, so no step misses one */
async function untilOnScreen(page: Page, text: string) {
  for (let step = 0; step < 400; step++) {
    if ((await onScreen(page).textContent()) === text) return;
    await page.clock.runFor(STEP_MS);
  }
  await expect(onScreen(page)).toHaveText(text);
}

async function setUp(page: Page, request: Parameters<typeof newPlayer>[1]) {
  await page.clock.install({ time: new Date('2026-12-01T10:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-01T10:00:05Z'));
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
}

/** From the brief to the first message */
async function toTheGame(page: Page) {
  await page.goto('/units/stranger/stages/3');
  const start = page.getByRole('button', { name: 'להדליק את המכונה' });
  for (let step = 0; step < 200 && !(await start.isVisible()); step++) await page.clock.runFor(50);
  await start.click();
  await page.getByRole('button', { name: 'כן, אני אעזור ▸' }).click();
  await page.getByRole('button', { name: 'הבא ▸' }).click();
  await page.getByRole('button', { name: 'הבא ▸' }).click();
  await page.getByRole('button', { name: 'הבנתי, מתחילים ▸' }).click();
  await expect(page.getByRole('button', { name: '✋ עצור!' })).toBeVisible();
}

test.describe('stage 3: the time machine', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test(
    'QueenB asks for help, the tour leads in, a sign is caught, an ordinary message is not, and the space key stops too',
    WEBGL,
    async ({ page, request }) => {
      test.slow();
      await setUp(page, request);
      await toTheGame(page);

      /* The screen is a canvas of its own, drawn by PixiJS, with a label for a screen reader */
      const screen = page.getByRole('img', { name: 'מכונת הזמן' });
      await expect(screen.locator('canvas')).toBeVisible();

      await untilOnScreen(page, FIRST_NORMAL);
      await page.getByRole('button', { name: '✋ עצור!' }).click();
      await expect(page.locator('.guide p')).toHaveText('זו הודעה רגילה. חכי לסימן אזהרה.');
      await expect(page.locator('#lamps')).toHaveText('0/13');

      await untilOnScreen(page, FIRST_SIGN);
      await page.getByRole('button', { name: '✋ עצור!' }).click();
      await expect(page.locator('.guide p')).toContainText('נכון! גיל ועיר הם פרטים אישיים');
      await expect(page.locator('#lamps')).toHaveText('1/13');
      await expect(page.getByRole('banner')).toContainText('15');

      /* The time stands while the sign is explained; then the next signs come, and the space key catches one */
      await page.clock.runFor(2500);
      await untilOnScreen(page, 'באיזה בית ספר את לומדת?');
      await page.keyboard.press('Space');
      await expect(page.locator('#lamps')).toHaveText('2/13');
    },
  );

  test('on a phone the screen and the stop button fit the width', WEBGL, async ({ page, request }) => {
    test.slow();
    await page.setViewportSize({ width: 390, height: 844 });
    await setUp(page, request);
    await toTheGame(page);
    const screen = await page.getByRole('img', { name: 'מכונת הזמן' }).boundingBox();
    const stop = await page.getByRole('button', { name: '✋ עצור!' }).boundingBox();
    expect(screen && screen.x >= 0 && screen.x + screen.width <= 390).toBe(true);
    expect(stop && stop.x >= 0 && stop.x + stop.width <= 390).toBe(true);
    /* No sideways scroll */
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});
