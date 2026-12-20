// The map and the closet with the real server: what the player chooses is saved, and is still there on the next
// visit.
import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

for (const width of [1280, 390]) {
  test(`an assigned student switches units by keyboard and keeps the choice after reload (${String(width)}px)`, async ({
    page,
    request,
  }, testInfo) => {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : 844 });
    const player = await newPlayer(page, request);
    await player.update({ beeChosen: true });
    const unitsResponse = await page.request.get('/api/units');
    expect(unitsResponse.ok()).toBe(true);
    const { units } = (await unitsResponse.json()) as {
      units: { unit: { id: string; title: string } }[];
    };
    const firstUnit = units[0]?.unit;
    const secondUnit = units[1]?.unit;
    if (!firstUnit || !secondUnit) throw new Error('The assigned student needs at least two units');
    const switchByKeyboard = async (title: string) => {
      const saved = page.waitForResponse(
        (response) => response.url().endsWith('/api/me') && response.request().method() === 'PATCH',
      );
      const button = page.locator('.unitbtn').filter({ hasText: title });
      await button.focus();
      await page.keyboard.press('Enter');
      expect((await saved).ok()).toBe(true);
    };

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: firstUnit.title })).toBeVisible();
    await expect(page.locator('.more')).toBeVisible();
    const second = page.locator('.unitbtn').filter({ hasText: secondUnit.title });
    await expect(second).not.toContainText('דוגמה');
    await switchByKeyboard(secondUnit.title);
    await expect(page.getByRole('heading', { level: 1, name: secondUnit.title })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: secondUnit.title })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`assigned-map-${String(width)}.png`), fullPage: true });

    await switchByKeyboard(firstUnit.title);
    await expect(page.getByRole('heading', { level: 1, name: firstUnit.title })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: firstUnit.title })).toBeVisible();

    if (width === 390) {
      await page.goto('/units/not-assigned/stages/1');
      const card = page.locator('.status-page');
      await expect(page.getByRole('heading', { name: 'הדף לא נמצא' })).toBeVisible();
      await expect(card).toHaveCSS('padding', '20px');
      await page.screenshot({ path: testInfo.outputPath('not-found-390.png'), fullPage: true });
    }
  });
}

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
  await player.update({ beeChosen: true, currentUnitId: 'stranger' });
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
