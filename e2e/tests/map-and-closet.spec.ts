// The map and the closet with the real server: what the player chooses is saved, and is still there on the next
// visit.
import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

test('the first visit: QueenB is dressed, and the map remembers her on the next visit', async ({
  page,
  request,
}) => {
  await newPlayer(page, request);
  await page.goto('/');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'נעים להכיר' }).click();
  await dialog.getByRole('button', { name: 'לבנדר' }).click();
  await dialog.getByRole('button', { name: 'המשך' }).click();
  await dialog.getByRole('button', { name: 'כתר' }).click();
  await dialog.getByRole('button', { name: 'המשך' }).click();
  await dialog.getByRole('button', { name: 'המשך' }).click();
  await dialog.getByRole('button', { name: 'יוצאות לדרך' }).click();
  await expect(dialog).toBeHidden();

  await page.reload();
  await expect(page.getByRole('button', { name: /התחילי · שלב 1/ })).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('link', { name: 'הארון של QueenB' }).first().click();
  await expect(page.getByRole('button', { name: 'לבנדר' })).toHaveAttribute('aria-pressed', 'true');
});

test('a stage’s saved XP shows on the map, and the next stage opens', async ({ page, request }) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await player.saveScore('stranger', 1, 40);
  await page.goto('/');
  await expect(page.getByText('+40 XP')).toBeVisible();
  await expect(page.locator('#total')).toHaveText('40');
  await page.getByRole('button', { name: /התחילי · שלב 2/ }).click();
  await expect(page).toHaveURL('/units/stranger/stages/2');
});

test('an item worn in the closet stays on after a reload', async ({ page, request }) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await page.goto('/closet');
  await page.getByRole('tab', { name: /ראש/ }).click();
  /* Waits for the server's answer, not only for the change shown at once */
  const saved = page.waitForResponse(
    (response) => response.url().endsWith('/api/me') && response.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'פרח' }).click();
  await expect(page.getByRole('button', { name: 'פרח' })).toHaveAttribute('aria-pressed', 'true');
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await page.getByRole('tab', { name: /ראש/ }).click();
  await expect(page.getByRole('button', { name: 'פרח' })).toHaveAttribute('aria-pressed', 'true');
});
