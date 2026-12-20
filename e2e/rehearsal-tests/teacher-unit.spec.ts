// Section 20 of docs/phone-catalog.md, on Postgres after the conversion: a teacher asks for a draft (the mock provider), saves
// it, publishes it and assigns it to their class from the class units list, and their student finds it on the map and
// opens its first stage. The teacher and the student are the rehearsal's (backend/scripts/rehearsal-login.ts).
import type { TeacherClassesResponse, UnitViewV5 } from '@beesafe/shared';
import { expect, test } from '@playwright/test';

const TEACHER = { idNumber: '000000099', password: 'beesafe-local' };
const STUDENT = { idNumber: '000000098', password: 'beesafe-local' };

test('a unit made with the mock is published, assigned and opened by the student from the map', async ({
  page,
  browser,
  baseURL,
}) => {
  const headers = { Origin: String(baseURL) };
  expect((await page.request.post('/api/auth/login', { headers, data: TEACHER })).ok()).toBe(true);

  const generated = await page.request.post('/api/units/generate', {
    headers,
    data: { topic: 'מסעדת רובוטים בחלל', ageGroup: '10-12', lang: 'he' },
  });
  expect(generated.status()).toBe(200);
  const { draft } = (await generated.json()) as { draft: Record<string, unknown> };
  const saved = await page.request.post('/api/units', { headers, data: { unit: draft } });
  expect(saved.status()).toBe(201);
  const { unit: view } = (await saved.json()) as { unit: UnitViewV5 };
  const { id, title } = view.unit;

  const published = await page.request.post(`/api/units/${id}/publish`, {
    headers,
    data: { revision: view.revision },
  });
  expect(published.status()).toBe(200);
  expect(((await published.json()) as { unit: UnitViewV5 }).unit.status).toBe('approved');

  const { classes, readyUnits } = (await (
    await page.request.get('/api/teacher/classes')
  ).json()) as TeacherClassesResponse;
  expect(readyUnits).toContainEqual({ id, title });
  const classroom = classes.find(({ name }) => name === 'Rehearsal class');
  if (!classroom) throw new Error('The rehearsal teacher has no class');
  const assigned = await page.request.post(`/api/teacher/classes/${classroom.id}/assignments`, {
    headers,
    data: { unitId: id },
  });
  expect(assigned.status()).toBe(201);

  const student = await browser.newPage({ baseURL: String(baseURL), locale: 'he-IL' });
  try {
    expect((await student.request.post('/api/auth/login', { headers, data: STUDENT })).ok()).toBe(true);
    expect((await student.request.patch('/api/me', { headers, data: { beeChosen: true } })).ok()).toBe(true);
    await student.goto('/');
    await expect(student.getByText(title).first()).toBeVisible();
    await student.goto(`/units/${id}/stages/1`);
    await expect(student).toHaveTitle(/שלב 1/);
    await expect(student.getByRole('heading', { level: 1 })).toContainText(title);
    await expect(student.getByRole('alert')).toHaveCount(0);
    expect((await student.request.put(`/api/me/scores/${id}/1`, { headers, data: { xp: 40 } })).ok()).toBe(
      true,
    );
  } finally {
    await student.context().close();
  }
  const progress = await page.request.get(`/api/teacher/classes/${classroom.id}/progress`);
  expect(JSON.stringify(await progress.json())).toContain(id);
});
