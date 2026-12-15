// Stage 1 with the real server, for a unit in the template (bully): the player finds every clue, the score is
// saved, QueenB's new items are offered, and the map shows the stage done.
import { expect, test, type Page } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

/** Opens each app of the phone and taps every clue in it */
async function findAllClues(page: Page) {
  for (const app of ['chat', 'group', 'alerts']) {
    await page.locator(`[data-app="${app}"]`).click();
    for (const clue of await page.locator('[data-clue]').all()) await clue.click();
    await page.locator('[data-home]').click();
  }
}

test('stage 1 of a unit in the template: every clue found, the score saved, and the stage done on the map', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true, currentUnitId: 'bully' });
  await page.goto('/units/bully/stages/1');
  await page.getByRole('button', { name: 'פתחי את הטלפון' }).click();
  await findAllClues(page);
  await expect(page.locator('#count')).toHaveText('6 / 6 ראיות');

  await expect(page.locator('#reveal')).toBeVisible();
  await expect(page.locator('#xpEnd')).toHaveText('170 XP');

  /* 170 XP opens QueenB's first items. The page behind the dialog cannot be reached, and Escape closes it */
  const dialog = page.getByRole('dialog', { name: 'פריט חדש נפתח' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'ללבוש עכשיו' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'אחר כך' })).toBeFocused();
  const canFocusBehind = () =>
    page.evaluate(() => {
      const again = document.querySelector<HTMLElement>('#again');
      again?.focus();
      return document.activeElement === again;
    });
  expect(await canFocusBehind()).toBe(false);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  expect(await canFocusBehind()).toBe(true);

  const scores = await request.get('/api/me/scores', { headers: { 'X-Player-Id': player.id } });
  expect(await scores.json()).toMatchObject({ scores: [{ unitId: 'bully', stage: 1, bestXp: 170 }] });

  await page.locator('#reveal .tomap').click();
  await expect(page).toHaveURL('/');
  await expect(page.getByText('+170 XP')).toBeVisible();
  await expect(page.getByRole('button', { name: /התחילי · שלב 2/ })).toBeVisible();
});

test('"wear now" in the unlock dialog dresses QueenB at the end of the stage', async ({ page, request }) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await page.goto('/units/bully/stages/1');
  await page.getByRole('button', { name: 'פתחי את הטלפון' }).click();
  await findAllClues(page);
  const dialog = page.getByRole('dialog', { name: 'פריט חדש נפתח' });
  await dialog.getByRole('button', { name: 'ללבוש עכשיו' }).click();
  await expect(dialog).toBeHidden();
  await expect
    .poll(async () => {
      const me = await request.get('/api/me', { headers: { 'X-Player-Id': player.id } });
      return Object.keys(((await me.json()) as { player: { beeLook: object } }).player.beeLook).length;
    })
    .toBe(1);
});
