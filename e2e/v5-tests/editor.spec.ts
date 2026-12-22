import { test, expect } from '@playwright/test';
import { newPlayer } from '../support/player.ts';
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
    const field = page.locator('[data-p="title"]');
    const save = page.locator('.bar2 button').last();
    const stale = await page.context().newPage();
    let url = '';
    for (const verb of ['POST', 'PUT']) {
      await field.fill(title + ' ' + verb);
      await expect(save).toBeDisabled();
      for (let i = 0; i < 4; i++) await page.locator('.ok-btn').nth(i).click();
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
        await expect(stale.locator('[data-p="title"]')).toHaveValue(title + ' POST');
        await page.reload();
        await page.getByRole('button', { name: title + ' POST' }).click();
        await expect(field).toHaveValue(title + ' POST');
      } else {
        await expect(links.first()).toHaveAttribute('href', url);
        const staleTitle = stale.locator('[data-p="title"]');
        await staleTitle.fill(title);
        for (let i = 0; i < 4; i++) await stale.locator('.ok-btn').nth(i).click();
        const staleSave = stale.locator('.bar2 button').last();
        await staleSave.click();
        await expect(stale.getByRole('alert')).toBeVisible();
        await expect(staleTitle).toHaveValue(title);
        await staleSave.click();
        await expect(staleTitle).toHaveValue(title + ' PUT');
        await stale.close();
        await links.first().click();
        await expect(page).toHaveURL(new RegExp(url + '$'));
      }
    }
  });
