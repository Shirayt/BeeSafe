// The certificate page with the real server: it opens for a finished unit, draws the certificate and downloads
// it as a PNG; the map's cup is locked until then; and a unit that is not finished goes back to the map.
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

const STAGES = [1, 2, 3, 4, 5];

test('a finished unit: the cup on the map opens the certificate, which is drawn and downloaded', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  for (const stage of STAGES) await player.saveScore('stranger', stage, 40);
  await page.goto('/');
  await page.getByRole('button', { name: 'התעודה שלי' }).click();
  await expect(page).toHaveURL('/units/stranger/certificate');
  await expect(page.getByRole('heading', { name: 'סיימת את "הזר הנחמד מדי"' })).toBeVisible();

  await page.getByRole('button', { name: 'ליצור תעודה' }).click();
  await expect(page.getByText('צריך שם כדי ליצור תעודה')).toBeVisible();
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

test('a unit that is not finished: the cup is locked, and the certificate address goes back to the map', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  for (const stage of STAGES.slice(0, 4)) await player.saveScore('stranger', stage, 40);
  await page.goto('/');
  await page.getByRole('button', { name: /התעודה שלי · נעול/ }).click();
  await expect(page.getByText('התעודה נפתחת אחרי שמסיימים את כל השלבים')).toBeVisible();
  await expect(page).toHaveURL('/');

  await page.goto('/units/stranger/certificate');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('button', { name: /התעודה שלי · נעול/ })).toBeVisible();
});

test('with every stage open, the cup opens the certificate of a unit not finished', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true, allStagesOpen: true });
  await page.goto('/');
  await page.getByRole('button', { name: 'התעודה שלי' }).click();
  await expect(page).toHaveURL('/units/stranger/certificate');
  await expect(page.getByRole('textbox', { name: 'השם שלך' })).toBeVisible();
});

test('on a phone the certificate fits the screen', async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  for (const stage of STAGES) await player.saveScore('stranger', stage, 40);
  await page.goto('/units/stranger/certificate');
  await page.getByRole('textbox', { name: 'השם שלך' }).fill('נועה');
  await page.getByRole('button', { name: 'ליצור תעודה' }).click();
  await expect(page.getByRole('img', { name: 'תעודה' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
