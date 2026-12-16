// Stage 4 with the real server, in a real browser: the flight, a pause from the keyboard and from leaving the window,
// the friend at the end, the score saved, and the way on to the certificate. The page's clock is paused and run by the test,
// and chance is fixed, so every run plays the same frames.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { newPlayer } from '../support/player.ts';
import { friendSpot, untilShown } from '../support/swarm.ts';

/** The basic level's time to collect, and a little more */
const COLLECT_MS = 81_000;

/** A new player who has chosen their bee, on a paused clock with fixed chance */
async function setUp(page: Page, request: APIRequestContext) {
  await page.clock.install({ time: new Date('2026-12-01T10:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-01T10:00:05Z'));
  await page.addInitScript(() => {
    Math.random = () => 0.42;
  });
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  return player;
}

/** From the brief to "fly!", in the basic level */
async function fly(page: Page) {
  await page.goto('/units/stranger/stages/4');
  const start = page.getByRole('button', { name: 'לעוף עם QueenB' });
  await untilShown(page, start);
  await start.click();
  const ready = page.getByRole('dialog', { name: 'מוכנה?' });
  await untilShown(page, ready);
  await expect(ready.getByRole('button', { name: 'לעוף!' })).toBeFocused();
  await ready.getByRole('button', { name: 'לעוף!' }).click();
  await expect(ready).toBeHidden();
}

test('stage 4: the time runs out, QueenB flies to the friend, the score is saved, and the certificate is next', async ({
  page,
  request,
}) => {
  const player = await setUp(page, request);
  /* The other stages are done, so this score finishes the unit */
  for (const stage of [1, 2, 3]) await player.saveScore('stranger', stage, 0);
  await fly(page);
  await page.clock.runFor(COLLECT_MS);
  /* The friend of the unit's s4 */
  await expect(page.locator('#hTime')).toHaveText('אל מאיה');
  await expect(page.locator('#honeyBtn')).toBeHidden();

  const friend = await friendSpot(page);
  await page.mouse.click(friend.x, friend.y);
  await page.clock.runFor(8000);
  /* The score opens QueenB's first items */
  const unlocked = page.getByRole('dialog', { name: 'פריט חדש נפתח' });
  await untilShown(page, unlocked);
  await unlocked.getByRole('button', { name: 'אחר כך' }).click();

  await expect(page.getByRole('heading', { level: 2, name: 'מאיה לא לבד' })).toBeVisible();
  await expect(page.locator('#end .key')).toContainText('עזרה היא עבודת צוות');
  const xp = Number((await page.locator('#xpEnd').textContent())?.replace(/\D/g, ''));
  /* At least the jar's 15 and the arrival's 15 */
  expect(xp).toBeGreaterThanOrEqual(30);
  const scores = await request.get('/api/me/scores', { headers: { 'X-Player-Id': player.id } });
  expect(await scores.json()).toMatchObject({
    scores: expect.arrayContaining([
      { unitId: 'stranger', stage: 4, bestXp: xp, updatedAt: expect.any(String) },
    ]),
  });

  await page.getByRole('link', { name: 'לתעודה שלי' }).click();
  await expect(page).toHaveURL('/units/stranger/certificate');
});

test('a pause: P and Escape on the keyboard, and leaving the window; the time stands while it lasts', async ({
  page,
  request,
}) => {
  await setUp(page, request);
  await fly(page);
  await page.clock.runFor(2000);
  const time = page.locator('#hTime');
  const paused = page.getByRole('dialog', { name: 'הפסקה' });

  await page.keyboard.press('p');
  await expect(paused).toBeVisible();
  await expect(paused.getByRole('button', { name: 'להמשיך' })).toBeFocused();
  const before = await time.textContent();
  await page.clock.runFor(5000);
  await expect(time).toHaveText(before ?? '');
  await page.keyboard.press('Escape');
  await expect(paused).toBeHidden();
  await page.clock.runFor(3000);
  await expect(time).not.toHaveText(before ?? '');

  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(paused).toBeVisible();
  await paused.getByRole('button', { name: 'להמשיך' }).click();
  await expect(paused).toBeHidden();
});
