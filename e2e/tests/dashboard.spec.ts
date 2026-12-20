// The teacher's class pages with the real server: a teacher with no class, a class that is not hers, and the pages on
// a phone. Assigning a unit and following a student's progress is in class-assignments.spec.ts.
import type { TeacherClassesResponse } from '@beesafe/shared';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { credentialsFor, newPlayer } from '../support/player.ts';

/** A new class of the seeded teacher, with one student and the ready-made units. Leaves her signed in on `page` */
async function newClass(page: Page, setup: APIRequestContext, origin: string) {
  const student = await credentialsFor(setup, origin, 'student');
  const login = await page.request.post('/api/auth/login', {
    headers: { Origin: origin },
    data: { idNumber: '000000001', password: 'beesafe-local' },
  });
  expect(login.ok()).toBe(true);
  const response = await page.request.get('/api/teacher/classes');
  const { classes } = (await response.json()) as TeacherClassesResponse;
  const name = `Test class ${student.idNumber}`;
  const classroom = classes.find((item) => item.name === name);
  if (!classroom) throw new Error(`The seeded teacher has no class "${name}"`);
  return classroom;
}

test('a teacher with no class is told so, and is offered no class pages', async ({ page, request }) => {
  await newPlayer(page, request, 'teacher');
  await page.goto('/teacher/dashboard');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('עוד אין לך כיתה');
  await expect(page).toHaveURL('/teacher/dashboard');
  await expect(page.getByRole('link', { name: 'יחידות', exact: true })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'כיתה' })).toHaveCount(0);
});

test('a class of another teacher, or an address that is no class, is not found, with a way home', async ({
  page,
  request,
  baseURL,
}) => {
  const theirs = await newClass(page, request, String(baseURL));
  await newPlayer(page, request, 'teacher');
  for (const path of [
    `/teacher/classes/${theirs.id}`,
    `/teacher/classes/${theirs.id}/units`,
    '/teacher/classes/no-such-class',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('הכיתה לא נמצאה');
    await expect(page.getByText(theirs.name)).toHaveCount(0);
  }
  await page.getByRole('link', { name: 'חזרה לכיתה שלי' }).click();
  await expect(page).toHaveURL('/teacher/dashboard');
});

test('on a phone the class page and the units page do not scroll sideways', async ({
  page,
  request,
  baseURL,
}) => {
  const classroom = await newClass(page, request, String(baseURL));
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  await page.goto(`/teacher/classes/${classroom.id}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(classroom.name);
  expect(await overflow()).toBeLessThanOrEqual(0);

  await page.goto(`/teacher/classes/${classroom.id}/units`);
  /* The assigned units and the student's progress in each are the widest the page gets */
  await expect(page.getByText('0 מתוך 4 שלבים').first()).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
});
