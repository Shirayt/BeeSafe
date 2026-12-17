// The teacher dashboard with the real server: the sample class, its filters, the drawer, a cheer, and the lesson. The
// class is a sample, so what a teacher does here is kept only until the page is reloaded.
import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

test('the dashboard shows the sample class, filters it, and opens a student in a drawer that closes on Escape', async ({
  page,
  request,
}) => {
  await newPlayer(page, request, 'teacher');
  await page.goto('/teacher/dashboard');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("הזר הנחמד מדי · ח'2");
  await expect(page.locator('#rows tr')).toHaveCount(29);
  await expect(page.locator('#due')).toHaveText('נשארו 15 ימים עד 20.12');

  await page
    .getByRole('group', { name: 'סינון' })
    .getByRole('button', { name: /^תקועים/ })
    .click();
  await expect(page.locator('#rows tr')).toHaveCount(2);
  await page.getByRole('searchbox', { name: 'חיפוש שם' }).fill('תמר');
  await expect(page.locator('#rows tr')).toHaveCount(1);

  const name = page.getByRole('button', { name: 'תמר' });
  await name.click();
  const drawer = page.getByRole('complementary', { name: 'פרטי תלמיד' });
  await expect(drawer).toBeVisible();
  await expect(page.getByRole('button', { name: 'סגירה' })).toBeFocused();
  await expect(drawer.getByRole('heading', { name: 'תמר' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(name).toBeFocused();
});

test('a cheer is written from a template, sent with a plane and a toast, and the student shows as cheered', async ({
  page,
  request,
}) => {
  await newPlayer(page, request, 'teacher');
  await page.goto('/teacher/dashboard');
  await page.getByRole('button', { name: 'עידוד', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: 'הודעת עידוד' });
  await expect(dialog.getByLabel('נוסח ההודעה')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: 'עידוד', exact: true }).first().click();
  await dialog.getByRole('button', { name: 'שליחה' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#toast')).toContainText('ההודעה נשלחה');
  await expect(page.locator('.plane')).toHaveCount(1);
  await expect(page.locator('.plane')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'נשלח היום' })).toHaveCount(1);
  await expect(page.locator('#strip')).toContainText('1 הודעות עידוד נשלחו');
  /* The class is a sample: a reload starts again */
  await page.reload();
  await expect(page.getByRole('button', { name: 'נשלח היום' })).toHaveCount(0);
});

test('the lesson for the weakest sign is prepared and shown, with its parts, ready to copy', async ({
  page,
  request,
}) => {
  await newPlayer(page, request, 'teacher');
  await page.goto('/teacher/dashboard');
  await page.getByRole('button', { name: 'להכין את השיעור' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'מכין את השיעור...' })).toBeVisible();
  await expect(dialog.getByRole('heading', { name: /התחזות ושעות הלילה/ })).toBeVisible();
  await expect(dialog.getByRole('heading', { level: 4 })).toHaveCount(3);
  await expect(dialog.getByText('מערך לדוגמה')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'סגירה' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('on a phone the dashboard fits the screen, and the page does not scroll sideways', async ({
  page,
  request,
}) => {
  await newPlayer(page, request, 'teacher');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/teacher/dashboard');
  await expect(page.locator('#rows tr').first()).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'תמר' }).click();
  await expect(page.locator('#drawer')).toBeVisible();
  const box = await page.locator('#drawer').boundingBox();
  /* Whole pixels: the browser measures an element that slides in as 390.00001 */
  expect(Math.round(box?.width ?? Infinity)).toBeLessThanOrEqual(390);
});
