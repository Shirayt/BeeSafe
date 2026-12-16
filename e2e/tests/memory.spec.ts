// Stage 5 with the real server: every pair found, the certificate drawn and downloaded, the score saved, and the
// certificate counted on the map. And the time-up dialog, as only a browser shows it.
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

const PAIRS = 8;

async function dealHard(page: Page) {
  await page.getByRole('button', { name: /רמה מאתגרת/ }).click();
  await page.getByRole('button', { name: 'לפרוס את הקלפים' }).click();
}

async function findEveryPair(page: Page) {
  for (let pair = 0; pair < PAIRS; pair++) {
    await page
      .locator(`.mc[data-id="${String(pair)}"]`)
      .first()
      .click();
    await page.locator(`.mc[data-id="${String(pair)}"]:not(.up)`).click();
    await expect(page.locator(`.mc.got[data-id="${String(pair)}"]`)).toHaveCount(2);
  }
}

test('stage 5: every pair found, the certificate downloaded, the score saved and counted on the map', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  /* The other stages are done: a certificate counts when every stage is */
  for (const stage of [1, 2, 3, 4]) await player.saveScore('stranger', stage, 0);
  await page.goto('/units/stranger/stages/5');
  await dealHard(page);
  await findEveryPair(page);

  /* The score opens QueenB's first items; the page behind the dialog is inert until it closes */
  await page.getByRole('dialog', { name: 'פריט חדש נפתח' }).getByRole('button', { name: 'אחר כך' }).click();
  await expect(page.getByRole('heading', { name: 'סיימת את "הזר הנחמד מדי"' })).toBeVisible();
  /* 15 for the first pair and 30 for each of the next seven, and a point for each second left */
  const xp = Number((await page.locator('#xp').textContent())?.replace(/\D/g, ''));
  expect(xp).toBeGreaterThan(225);
  expect(xp).toBeLessThanOrEqual(225 + 75);
  const scores = await request.get('/api/me/scores', { headers: { 'X-Player-Id': player.id } });
  const { scores: saved } = (await scores.json()) as { scores: { stage: number; bestXp: number }[] };
  expect(saved.find(({ stage }) => stage === 5)?.bestXp).toBe(xp);

  await page.getByRole('textbox', { name: 'השם שלך' }).fill('נועה');
  await page.getByRole('button', { name: 'ליצור תעודה' }).click();
  await expect(page.getByRole('img', { name: 'תעודה' })).toBeVisible();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'הורדת התעודה' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('תעודה-נועה.png');
  const png = await readFile(await download.path());
  /* A PNG file starts with these bytes */
  expect(png.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

  await page.locator('#certBtns .tomap').click();
  await expect(page).toHaveURL('/');
  await expect(page.locator('#certs')).toHaveText('1');
});

test('when the time is up, the page behind the dialog cannot be reached, and Escape goes on without the clock', async ({
  page,
  request,
}) => {
  await page.clock.install();
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await page.goto('/units/stranger/stages/5');
  await dealHard(page);
  const firstCard = page.locator('.mc').first();
  await firstCard.focus();
  await page.clock.fastForward('01:20');

  const dialog = page.getByRole('dialog', { name: 'הזמן נגמר' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'להמשיך בלי שעון' })).toBeFocused();
  const canFocusBehind = () =>
    page.evaluate(() => {
      const card = document.querySelector<HTMLElement>('.mc');
      card?.focus();
      return document.activeElement === card;
    });
  expect(await canFocusBehind()).toBe(false);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(firstCard).toBeFocused();
  await expect(page.locator('#secs')).toHaveText('∞');
});
