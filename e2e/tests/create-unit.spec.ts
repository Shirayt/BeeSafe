// The unit creation page with the real server: a teacher makes a unit from a topic, reviews and approves every stage,
// assigns it, and plays it as a student. What the unit says is saved by the server, so it is on the map afterwards.
import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

/* The four templates fill in for about four seconds before the review opens */
const MAKING_MS = 15_000;

test('a teacher makes a unit, approves every stage, assigns it and plays it from the map', async ({
  page,
  request,
}) => {
  test.skip(test.info().project.name === 'v5-shared-specs', 'The legacy assignment simulation is v4 only');
  const player = await newPlayer(page, request, 'teacher');
  await player.update({ beeChosen: true });
  await page.goto('/teacher/create-unit');

  await page.getByRole('button', { name: 'בריונות ברשת' }).click();
  await page.getByRole('button', { name: 'יצירת היחידה' }).click();
  await expect(page.getByText('0/4 שלבים אושרו')).toBeVisible({ timeout: MAKING_MS });
  await expect(page.getByRole('button', { name: 'המשך להקצאה' })).toBeDisabled();

  /* Her own title: it is what the map shows */
  const title = page.locator('[data-p="title"]');
  await title.fill('המילים שלי');
  for (let stage = 0; stage < 4; stage++)
    await page.getByRole('button', { name: 'אישרתי את השלב' }).first().click();
  await expect(page.getByText('הכול מאושר')).toBeVisible();
  await page.getByRole('button', { name: 'המשך להקצאה' }).click();

  await expect(page.getByRole('heading', { name: 'למי להקצות?' })).toBeVisible();
  await page.getByRole('button', { name: 'הקצאת היחידה' }).click();
  await expect(page.getByRole('heading', { name: /"המילים שלי" הוקצתה ל־29 תלמידים/ })).toBeVisible();

  await page.getByRole('button', { name: 'לשחק ביחידה בתור תלמידה' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByText('המילים שלי').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /התחילי · שלב 1/ })).toBeVisible();

  /* The unit is the player's own: it is still there on the next visit */
  await page.reload();
  await expect(page.getByText('המילים שלי').first()).toBeVisible();
});

test('on a phone the form fits the screen, and the page does not scroll sideways', async ({
  page,
  request,
}) => {
  await newPlayer(page, request, 'teacher');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/teacher/create-unit');
  await expect(page.getByLabel('על מה היחידה?')).toBeVisible();
  await expect(page.getByRole('button', { name: 'יצירת היחידה' })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
