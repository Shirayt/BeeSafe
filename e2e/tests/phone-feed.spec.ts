// Stage 1 of the unit "feed" with the real server: the lock screen, eight clues, fixing the feed, and the score
// saved and shown on the map.
import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

test('stage 1 of the unit "feed": the phone unlocked, the clues found, the feed fixed and the score saved', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true, currentUnitId: 'feed' });
  await page.goto('/units/feed/stages/1');
  await page.getByRole('button', { name: /רמה מאתגרת/ }).click();
  await page.getByRole('button', { name: 'להדליק את הטלפון' }).click();

  /* The challenging level starts locked: Noa's birthday opens it */
  for (const key of '2208') await page.locator(`[data-k="${key}"]`).click();
  await expect(page.locator('#xp')).toHaveText('30 XP');
  await page.locator('[data-app="pixo"]').first().click();

  /* Eight clues: everything in Pixo, then Noa's messages and her notes */
  /* "Sponsored" on the shop's post; the note behind it is the same clue */
  await page.locator('.adtag').click();
  await page.locator('[data-bts="0"]').click();
  await page.locator('[data-clue="edited"]').click();
  await page.locator('[data-bts="2"]').click();
  await page.locator('#pi2 [data-clue="highlight"]').click();
  await page.locator('[data-why="2"]').click();
  await page.locator('[data-clue="algo"]').click();
  await page.locator('[data-tab="me"]').click();
  await page.locator('[data-clue="deleted"]').click();
  await page.locator('[data-tab="act"]').click();
  await page.locator('[data-clue="likes"]').click();
  for (const app of ['msgs', 'notes']) {
    await page.locator('.homebar').click();
    await page.locator(`[data-app="${app}"]`).first().click();
    await page.locator('[data-go][data-arg]').first().click();
    await page.locator('[data-clue]').first().click();
  }
  await expect(page.locator('#cn')).toHaveText('8/10');

  /* The board, from the keyboard: focus goes in, Escape brings it back */
  const board = page.getByRole('button', { name: 'לוח ראיות' });
  await board.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'סגירה' })).toBeFocused();
  await expect(page.locator('#ev .evc')).toHaveCount(8);
  await page.keyboard.press('Escape');
  await expect(board).toBeFocused();

  await page.getByRole('button', { name: 'לתיקון הפיד' }).click();
  for (const action of ['mute', 'hobby', 'likes', 'talk'])
    await page.locator(`[data-act="${action}"]`).click();
  await expect(page.locator('#mval')).toHaveText('90%');
  await page.locator('#fixDone').click();

  /* 30 for the lock, 8 clues × 20, and 30 + 5 for each of four helpful actions */
  await expect(page.locator('#xpEnd')).toHaveText('240 XP');
  await expect(page.getByRole('img', { name: 'דירוג: 2 מתוך 3 כוכבים' })).toBeVisible();
  await expect(page.locator('#fixDone')).toBeDisabled();
  const scores = await request.get('/api/me/scores', { headers: { 'X-Player-Id': player.id } });
  expect(await scores.json()).toMatchObject({ scores: [{ unitId: 'feed', stage: 1, bestXp: 240 }] });

  await page.getByRole('dialog').getByRole('button', { name: 'אחר כך' }).click();
  await page.locator('#reveal .tomap').click();
  await expect(page).toHaveURL('/');
  await expect(page.getByText('+240 XP')).toBeVisible();
});
