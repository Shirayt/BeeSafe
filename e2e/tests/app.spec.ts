import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

test('the app opens in Hebrew, right to left, with the map', async ({ page, request }) => {
  const player = await newPlayer(page, request);
  /* A student who has met QueenB: a new one starts at the welcome */
  await player.update({ beeChosen: true });
  await page.goto('/');
  await expect(page).toHaveTitle('BeeSafe · המסלול שלי');
  await expect(page.locator('html')).toHaveAttribute('lang', 'he');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('a stage shows its unit, loaded from the API through the client’s /api proxy', async ({
  page,
  request,
}) => {
  await newPlayer(page, request);
  await page.goto('/units/bully/stages/2');
  await expect(page.getByRole('heading', { level: 1 })).not.toBeEmpty();
  await expect(page.getByText('שלב 2 מתוך 4')).toBeVisible();
  await expect(page.getByRole('link', { name: 'חזרה למפה' })).toBeVisible();
});

test('a unit that does not exist is the not-found page, and its link goes back to the map', async ({
  page,
  request,
}) => {
  await newPlayer(page, request);
  await page.goto('/units/no-such-unit/stages/1');
  await expect(page.getByRole('heading', { name: 'הדף לא נמצא' })).toBeVisible();
  await page.getByRole('link', { name: 'חזרה למפה' }).click();
  await expect(page).toHaveURL('/');
});

test('the test language is left to right and has no Hebrew', async ({ page, request }) => {
  await newPlayer(page, request);
  await page.goto('/?lang=en-XA');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('body')).not.toContainText(/[\u0590-\u05FF]/);
});
