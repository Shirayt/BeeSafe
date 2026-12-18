import type { TeacherClassesResponse } from '@beesafe/shared';
import { expect, test } from '@playwright/test';

test('a teacher assigns units, the student completes four stages, and the teacher sees completion', async ({
  page,
  baseURL,
  browser,
}, testInfo) => {
  const origin = String(baseURL);
  const login = await page.request.post('/api/auth/login', {
    headers: { Origin: origin },
    data: { idNumber: '000000001', password: 'beesafe-local' },
  });
  expect(login.ok()).toBe(true);
  const response = await page.request.get('/api/teacher/classes');
  const { classes, readyUnits } = (await response.json()) as TeacherClassesResponse;
  const first = readyUnits.find((unit) => unit.id === 'bully');
  const second = readyUnits.find((unit) => unit.id !== first?.id);
  if (!first || !second) throw new Error('The demo needs two ready-made units');
  const demoClass = classes.find((item) => item.name === 'כיתת הדמו');
  if (!demoClass) throw new Error('The demo teacher needs a demo class');
  const initiallyAssigned = new Set(demoClass.assignments.map(({ unit }) => unit.id));
  await page.goto('/teacher/dashboard');
  const classroom = page.getByRole('region', { name: 'כיתת הדמו' });
  if (testInfo.retry === 0) await expect(classroom.getByText('עדיין לא הוקצו יחידות לכיתה.')).toBeVisible();
  await expect(page.getByText('תצוגת דוגמה · הנתונים שלהלן להמחשה בלבד')).toBeVisible();
  const picker = classroom.getByLabel('בחירת יחידה');
  const assign = classroom.getByRole('button', { name: 'הקצאת יחידה', exact: true });
  if (testInfo.retry === 0) await expect(assign).toBeDisabled();
  await picker.selectOption(first.id);
  await assign.click();
  await expect(classroom.locator('.class-assignment-confirmation')).toContainText(
    initiallyAssigned.has(first.id) ? 'כבר הוקצתה' : 'הוקצתה לכיתה',
  );
  await assign.click();
  await expect(classroom.locator('.class-assignment-confirmation')).toContainText('כבר הוקצתה');
  await picker.selectOption(second.id);
  await assign.click();
  await expect(classroom.locator('.class-assignment-confirmation')).toContainText(
    initiallyAssigned.has(second.id) ? 'כבר הוקצתה' : second.title,
  );
  await page.reload();
  await expect(classroom.getByRole('listitem')).toHaveText([first.title, second.title]);
  const progress = classroom.getByRole('region', { name: first.title, exact: true });
  const secondProgress = classroom.getByRole('region', { name: second.title, exact: true });
  if (testInfo.retry === 0) await expect(progress).toContainText('0 מתוך 4 שלבים');
  const student = await browser.newPage({
    baseURL: origin,
    locale: 'he-IL',
    viewport: { width: 900, height: 700 },
  });
  try {
    expect(
      (
        await student.request.post('/api/auth/login', {
          headers: { Origin: origin },
          data: { idNumber: '000000002', password: 'beesafe-local' },
        })
      ).ok(),
    ).toBe(true);
    expect(
      (
        await student.request.delete(`/api/me/units/${first.id}/progress`, { headers: { Origin: origin } })
      ).ok(),
    ).toBe(true);
    await page.reload();
    await expect(progress).toContainText('0 מתוך 4 שלבים');
    for (const stage of [1, 2, 3, 4]) {
      const saved = await student.request.put(`/api/me/scores/${first.id}/${String(stage)}`, {
        headers: { Origin: origin },
        data: { xp: 40 },
      });
      expect(saved.ok()).toBe(true);
    }
  } finally {
    await student.context().close();
  }
  await page.getByRole('link', { name: 'פיד אנשי חינוך' }).click();
  await expect(page).toHaveURL('/teacher/feed');
  await page.getByRole('link', { name: 'הכיתות שלי' }).click();
  await expect(page).toHaveURL('/teacher/dashboard');
  await expect(progress).toContainText('4 מתוך 4 שלבים');
  await expect(progress.getByText('הושלם', { exact: true })).toBeVisible();
  await expect(secondProgress).toContainText('0 מתוך 4 שלבים');
  await page.reload();
  await expect(progress).toContainText('4 מתוך 4 שלבים');
});
