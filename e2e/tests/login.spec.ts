import { expect, test } from '@playwright/test';
import { credentialsFor, newPlayer } from '../support/player.ts';

test('a signed-out visitor and a student cannot open teacher pages', async ({ page, request }) => {
  await page.goto('/teacher/feed');
  await expect(page).toHaveURL('/login');
  await newPlayer(page, request);
  for (const path of ['/teacher/dashboard', '/teacher/create-unit', '/teacher/feed']) {
    await page.goto(path);
    await expect(page).toHaveURL('/');
  }
  expect((await page.request.get('/api/feed')).status()).toBe(403);
});

test('signing out clears other tabs and the next account gets its own game data', async ({
  page,
  context,
  request,
}) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true, closetSeen: 2 });
  await player.saveScore('stranger', 1, 70);
  await page.goto('/closet');
  await page.evaluate(() => {
    localStorage.setItem('sqPlayerId', 'old-anonymous-id');
  });
  const second = await context.newPage();
  await second.goto('/');
  await expect(second).toHaveTitle('BeeSafe · המסלול שלי');
  await page.goto('/account');
  await page.getByRole('button', { name: 'יציאה מהחשבון' }).click();
  await expect(page).toHaveURL('/login');
  await expect(second).toHaveURL('/login');
  expect(await page.evaluate(() => localStorage.getItem('sqPlayerId'))).toBeNull();

  const next = await credentialsFor(request, new URL(page.url()).origin, 'student');
  await page.getByLabel('מספר תעודת זהות').fill(next.idNumber);
  await page.getByLabel('סיסמה', { exact: true }).fill(next.password);
  await page.getByRole('button', { name: 'כניסה', exact: true }).click();
  await expect(page).toHaveURL('/');
  await page.goBack();
  await expect(page).not.toHaveURL(/\/account$/);
  expect(await (await page.request.get('/api/me/scores')).json()).toEqual({ scores: [] });
});

test('a game returns to login with the unsaved progress warning when its session expires', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await page.goto('/units/bully/stages/1');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // Invalidate the cookie through the real server without notifying the open game.
  expect((await page.request.post('/api/auth/logout', { headers: player.headers })).status()).toBe(204);
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
  await expect(page).toHaveURL('/login?expired=game');
  await expect(page.getByRole('status')).toContainText('ייתכן שהתקדמות שלא נשמרה אבדה');
});

for (const width of [1280, 390]) {
  test(`login and skip at ${String(width)}px`, async ({ page, request, baseURL }) => {
    await page.setViewportSize({ width, height: 810 });
    const origin = String(baseURL);
    const credentials = await credentialsFor(request, origin, width === 1280 ? 'teacher' : 'student', true);
    await page.route('**/api/auth/login', async (route) => {
      expect(route.request().headers()['x-player-id']).toBeUndefined();
      expect(route.request().postDataJSON()).toEqual(credentials);
      await route.continue();
    });
    await page.goto('/login');
    const id = page.getByLabel('מספר תעודת זהות');
    await expect(id).toHaveAccessibleDescription('9 ספרות');
    await expect(id).toHaveAttribute('autocomplete', 'username');
    await expect(id).toHaveAttribute('inputmode', 'numeric');
    await expect(id).toHaveCSS('direction', 'ltr');
    const submit = page.getByRole('button', { name: 'כניסה', exact: true });
    await id.fill('000');
    await submit.click();
    await expect(id).toHaveAccessibleDescription('9 ספרות יש להזין 9 ספרות בדיוק.');
    await id.fill(credentials.idNumber);
    const password = page.getByLabel('סיסמה', { exact: true });
    await expect(password).toHaveAttribute('autocomplete', 'current-password');
    await expect(password).toHaveCSS('direction', 'ltr');
    await expect(password).toHaveCSS('padding-left', '54px');
    await password.fill(credentials.password);
    await page.getByRole('button', { name: 'הצגת הסיסמה' }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await expect(password).toHaveCSS('direction', 'ltr');
    await page.getByRole('combobox').selectOption('en');
    await expect(page.locator('#login-password')).toHaveCSS('padding-right', '54px');
    await page.getByRole('combobox').selectOption('he');
    if (width === 390) await page.setViewportSize({ width, height: 340 });
    await password.focus();
    await submit.click();
    await expect(page.getByRole('heading')).toHaveText('איך לפנות אליך?');
    await expect(page.getByRole('heading')).toBeFocused();
    await page.getByRole('button', { name: 'דילוג' }).click();
    await expect(page).toHaveURL(width === 1280 ? '/teacher/dashboard' : '/');
    await page.goto('/account');
    await expect(page.getByRole('heading')).toHaveText('הגדרות חשבון');
    await page.getByRole('combobox').selectOption('en');
    await expect(page.getByRole('main')).toHaveAttribute('dir', 'ltr');
    await expect(page.getByRole('heading')).toHaveText('Account settings');
    await page.getByRole('combobox').selectOption('ar');
    await expect(page.getByRole('main')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading')).toHaveText('إعدادات الحساب');
  });
}
