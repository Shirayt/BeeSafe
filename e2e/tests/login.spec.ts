import { expect, test } from '@playwright/test';

for (const width of [1280, 390]) {
  test(`login and skip at ${String(width)}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 810 });
    const profile = { displayName: 'Test', role: 'student', addressForm: null };
    // Use the real session endpoint (anonymous memory store). No external password provider in CI.
    await page.route('**/api/auth/login', async (route) => {
      expect(route.request().headers()['x-player-id']).toBeUndefined();
      expect(route.request().postDataJSON()).toEqual({ idNumber: '000000001', password: 'example' });
      await route.fulfill({ json: profile });
    });
    await page.route('**/api/me/address-form', async (route) => {
      expect(route.request().headers()['x-player-id']).toBeUndefined();
      expect(route.request().postDataJSON()).toEqual({ addressForm: 'neutral' });
      await route.fulfill({ json: { ...profile, addressForm: 'neutral' } });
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
    await id.fill('000000001');
    const password = page.getByLabel('סיסמה', { exact: true });
    await expect(password).toHaveAttribute('autocomplete', 'current-password');
    await expect(password).toHaveCSS('direction', 'ltr');
    await expect(password).toHaveCSS('padding-left', '54px');
    await password.fill('example');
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
    await expect(page.getByRole('heading')).toHaveText('הגדרות חשבון');
    await page.getByRole('combobox').selectOption('en');
    await expect(page.getByRole('main')).toHaveAttribute('dir', 'ltr');
    await expect(page.getByRole('heading')).toHaveText('Account settings');
    await page.getByRole('combobox').selectOption('ar');
    await expect(page.getByRole('main')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading')).toHaveText('إعدادات الحساب');
  });
}
