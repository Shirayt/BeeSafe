import { expect, test } from '@playwright/test';
import { credentialsFor, newPlayer } from '../support/player.ts';

test('a signed-out visitor and a student cannot open teacher pages', async ({ page, request }) => {
  await page.goto('/teacher/create-unit');
  await expect(page).toHaveURL('/login');
  const player = await newPlayer(page, request);
  /* Past the welcome, so that home is the map */
  await player.update({ beeChosen: true });
  for (const path of ['/teacher/dashboard', '/teacher/create-unit']) {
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
  await page
    .getByRole('alertdialog', { name: 'לצאת מהחשבון?' })
    .getByRole('button', { name: 'כן, לצאת' })
    .click();
  await expect(page).toHaveURL('/login');
  await expect(second).toHaveURL('/login');
  expect(await page.evaluate(() => localStorage.getItem('sqPlayerId'))).toBeNull();

  const next = await credentialsFor(request, new URL(page.url()).origin, 'student');
  await page.getByLabel('מספר תעודת זהות').fill(next.idNumber);
  await page.getByLabel('סיסמה', { exact: true }).fill(next.password);
  await page.getByRole('button', { name: 'כניסה', exact: true }).click();
  /* A student who has not met QueenB yet goes on from the map to her welcome */
  await expect(page).toHaveURL('/welcome');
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
  test(`login and QueenB's welcome at ${String(width)}px`, async ({ page, request, baseURL }) => {
    await page.setViewportSize({ width, height: 810 });
    const origin = String(baseURL);
    const teacher = width === 1280;
    const credentials = await credentialsFor(request, origin, teacher ? 'teacher' : 'student', true);
    await page.route('**/api/auth/login', async (route) => {
      expect(route.request().headers()['x-player-id']).toBeUndefined();
      expect(route.request().postDataJSON()).toEqual(credentials);
      await route.continue();
    });
    await page.goto('/login');
    /* QueenB welcomes from above the form, the same on a phone and a computer */
    const queen = page.getByRole('img', { name: 'QueenB' });
    const id = page.getByLabel('מספר תעודת זהות');
    const above = async () => {
      const [bee, field] = await Promise.all([queen.boundingBox(), id.boundingBox()]);
      if (!bee || !field) throw new Error('QueenB and the form are on the page');
      return bee.y + bee.height <= field.y;
    };
    expect(await above()).toBe(true);
    await expect(id).toHaveAccessibleDescription('9 ספרות');
    await expect(id).toHaveAttribute('autocomplete', 'username');
    await expect(id).toHaveAttribute('inputmode', 'numeric');
    await expect(id).toHaveCSS('direction', 'ltr');
    const submit = page.getByRole('button', { name: 'כניסה', exact: true });
    await expect(submit).toHaveCSS('min-height', '48px');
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
    await expect(page.getByRole('combobox', { name: 'שפה' }).locator('option')).toHaveText([
      'עברית',
      'العربية',
    ]);
    if (width === 390) await page.setViewportSize({ width, height: 340 });
    await password.focus();
    await submit.click();

    /* The first sign-in goes on to QueenB's welcome */
    await expect(page).toHaveURL('/welcome');
    if (width === 390) await page.setViewportSize({ width, height: 810 });
    await expect(page.getByText(teacher ? 'שלב 1 מתוך 2' : 'שלב 1 מתוך 5')).toBeVisible();
    await expect(page.locator('#welcome-say')).toBeFocused();
    await page.getByRole('radio', { name: 'العربية' }).check();
    await expect(page.getByText(teacher ? 'الخطوة 1 من 2' : 'الخطوة 1 من 5')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await page.getByRole('radio', { name: 'עברית' }).check();
    await page.getByRole('button', { name: 'המשך' }).click();
    const next = page.getByRole('button', { name: 'המשך' });
    await expect(next).toBeDisabled();
    await page.getByRole('radio', { name: /ניסוח ניטרלי/ }).check();
    await expect(page.getByText('שלב 2 מתוך')).toBeVisible();
    await next.click();
    if (teacher) {
      await expect(page).toHaveURL(/\/teacher\//);
    } else {
      await expect(page.getByText('שלב 3 מתוך 5')).toBeVisible();
      await page.getByRole('button', { name: 'דילוג על העיצוב' }).click();
      await page.getByRole('button', { name: 'אני כאן לעזור' }).click();
      await page.getByRole('button', { name: 'המשך' }).click();
      await page.getByRole('button', { name: 'יוצאים למסע' }).click();
      await expect(page).toHaveURL('/');
    }

    /* The settings: one card, the language changes the page at once */
    await page.goto('/account');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('הגדרות חשבון');
    await expect(page.getByRole('radio', { name: 'ניסוח ניטרלי' })).toBeChecked();
    await page.getByRole('radio', { name: 'العربية' }).check();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('إعدادات الحساب');
    await page.getByRole('radio', { name: 'עברית' }).check();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('הגדרות חשבון');
  });
}

test('a student who leaves the welcome comes back to it where it was, and returns go straight home', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request);
  await page.goto('/');
  await expect(page).toHaveURL('/welcome');
  await page.getByRole('button', { name: 'ורוד' }).click();
  await page.getByRole('button', { name: 'המשך' }).click();
  await expect(page.getByText('שלב 4 מתוך 5')).toBeVisible();

  /* Left here: the welcome goes on from the step she reached, and the look chosen was kept */
  await page.goto('/');
  await expect(page).toHaveURL('/welcome');
  await expect(page.getByText('שלב 4 מתוך 5')).toBeVisible();
  await page.getByRole('button', { name: 'חזרה', exact: true }).click();
  await expect(page.getByText('שלב 3 מתוך 5')).toBeVisible();
  await expect(page.getByRole('button', { name: 'ורוד' })).toHaveAttribute('aria-pressed', 'true');

  /* Once it is done, the map opens at once */
  await player.update({ beeChosen: true });
  await page.goto('/');
  await expect(page.locator('.node.cur')).toBeVisible();
  await expect(page).toHaveURL('/');
});
