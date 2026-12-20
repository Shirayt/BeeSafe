// Stage 1 reads its case from the unit the server sends: the same page shows Noa's investigation for "stranger"
// and "The missing package" for "missing-package", only by the unit in the address.
import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

test('the unit in the address picks the investigation, through the real server', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });

  await page.goto('/units/stranger/stages/1');
  await expect(page.getByRole('button', { name: 'בואו נתחיל בחקירה!' })).toBeVisible();
  await expect(page.getByText('החבילה שנעלמה')).toHaveCount(0);

  await page.goto('/units/missing-package/stages/1');
  await expect(page.getByRole('button', { name: 'בואו נתחיל בחקירה!' })).toBeVisible();
  await expect(page.getByText('החבילה שנעלמה').first()).toBeVisible();
});
