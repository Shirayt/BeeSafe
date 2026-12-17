import type { TeacherClassesResponse } from '@beesafe/shared';
import { expect, test } from '@playwright/test';

test('a teacher picks and assigns two ready-made units from an empty demo class', async ({
  page,
  baseURL,
}) => {
  const origin = String(baseURL);
  const login = await page.request.post('/api/auth/login', {
    headers: { Origin: origin },
    data: { idNumber: '000000002', password: 'beesafe-local' },
  });
  expect(login.ok()).toBe(true);
  const response = await page.request.get('/api/teacher/classes');
  const { readyUnits } = (await response.json()) as TeacherClassesResponse;
  const [first, second] = readyUnits;
  if (!first || !second) throw new Error('The demo needs two ready-made units');
  await page.goto('/teacher/dashboard');
  const classroom = page.getByRole('region', { name: 'כיתת הדמו' });
  await expect(classroom.getByText('עדיין לא הוקצו יחידות לכיתה.')).toBeVisible();
  await expect(page.getByText('תצוגת דוגמה · הנתונים שלהלן להמחשה בלבד')).toBeVisible();
  const picker = classroom.getByLabel('בחירת יחידה');
  const assign = classroom.getByRole('button', { name: 'הקצאת יחידה', exact: true });
  await expect(assign).toBeDisabled();
  await picker.selectOption(first.id);
  await assign.click();
  await expect(classroom.getByRole('status')).toContainText('הוקצתה לכיתה');
  await assign.click();
  await expect(classroom.getByRole('status')).toContainText('כבר הוקצתה');
  await picker.selectOption(second.id);
  await assign.click();
  await expect(classroom.getByRole('status')).toContainText(second.title);
  await page.reload();
  await expect(classroom.getByRole('listitem')).toHaveText([first.title, second.title]);
});
