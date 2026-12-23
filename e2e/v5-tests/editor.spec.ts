import { test, expect, type Page } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

/* The review shows the unit's title, and edits it in the side drawer; each stage is approved from the bar under it,
   which goes on to the next stage, the last one included */
const titleOf = (page: Page) => page.locator('.rv-overview h1');
async function setTitle(page: Page, value: string) {
  await page.locator('.rv-overview .rv-edit').click();
  await page.locator('.rv-drawer [data-p="title"]').fill(value);
  await page.locator('.rv-drawer button[type=submit]').click();
  await expect(page.locator('.rv-drawer')).toHaveCount(0);
}
async function approveAll(page: Page) {
  for (let i = 0; i < 4; i++) await page.locator('.rv-bar-stage .btn:not(.alt)').click();
  await expect(page.locator('.rv-stepper .is-ok')).toHaveCount(3);
}
for (const lang of ['he', 'ar'])
  test('teacher reviews, saves and updates a private draft ' + lang, async ({ page, request }) => {
    if (lang === 'ar') await page.setViewportSize({ width: 390, height: 844 });
    const player = await newPlayer(page, request, 'teacher');
    await player.update({ beeChosen: true });
    const path = '/teacher/create-unit?lang=' + lang;
    await page.goto(path);
    const title = lang === 'he' ? 'הגנה על הפרטיות' : 'حماية الخصوصية';
    await page.locator('#topic').fill(title);
    await page.locator('button[type=submit]').click();
    const save = page.locator('.bar2 button').last();
    const stale = await page.context().newPage();
    let url = '';
    for (const verb of ['POST', 'PUT']) {
      await setTitle(page, title + ' ' + verb);
      await expect(save).toBeDisabled();
      await approveAll(page);
      const response = page.waitForResponse(
        (r) =>
          r.request().method() === verb &&
          /\/api\/units(\/[^/]+)?$/.test(r.url()) &&
          !r.url().endsWith('validate'),
      );
      await save.click();
      expect((await response).ok()).toBeTruthy();
      const links = page.locator('.v5-links a');
      await expect(links).toHaveCount(4);
      if (verb === 'POST') {
        url = (await links.first().getAttribute('href')) ?? '';
        await stale.goto(path);
        await stale.getByRole('button', { name: title + ' POST' }).click();
        await expect(titleOf(stale)).toHaveText(title + ' POST');
        await page.reload();
        await page.getByRole('button', { name: title + ' POST' }).click();
        await expect(titleOf(page)).toHaveText(title + ' POST');
      } else {
        await expect(links.first()).toHaveAttribute('href', url);
        const staleTitle = titleOf(stale);
        await setTitle(stale, title);
        await approveAll(stale);
        const staleSave = stale.locator('.bar2 button').last();
        await staleSave.click();
        await expect(stale.getByRole('alert')).toBeVisible();
        await expect(staleTitle).toHaveText(title);
        await staleSave.click();
        await expect(staleTitle).toHaveText(title + ' PUT');
        await stale.close();
        await links.first().click();
        await expect(page).toHaveURL(new RegExp(url + '$'));
      }
    }
  });
