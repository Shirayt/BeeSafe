import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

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
