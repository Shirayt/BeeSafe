// The version 5 demo with the real server and the real client: the four ready-made units and a brand-new one, made through
// the API with an ID nobody has heard of, all open the same four game pages, with no game code written for them.
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

const STAGE_TITLES = [/שלב 1/, /שלב 2 · ממלכת הדבורה/, /שלב 3/, /שלב 4/];
const READY = ['stranger', 'bully', 'share', 'feed'];

test('a teacher makes, reads, edits and previews a unit written only as v5 JSON', async ({
  page,
  request,
}) => {
  const teacher = await newPlayer(page, request, 'teacher');
  const { headers } = teacher;
  const draft = JSON.parse(
    await readFile(new URL('../../docs/examples/unit-minimal.json', import.meta.url), 'utf8'),
  ) as Record<string, unknown>;

  const created = await page.request.post('/api/units', { headers, data: { unit: draft } });
  expect(created.status()).toBe(201);
  const { unit: view } = (await created.json()) as { unit: { unit: { id: string }; revision: string } };
  const id = view.unit.id;
  expect(READY).not.toContain(id);

  const got = await page.request.get(`/api/units/${id}`, { headers });
  expect(got.ok()).toBe(true);

  /* Edit: a stale revision is a conflict, the current one saves */
  const edited = { ...draft, title: 'כותרת חדשה' };
  const stale = await page.request.put(`/api/units/${id}`, {
    headers,
    data: { unit: edited, revision: 'x' },
  });
  expect(stale.status()).toBe(409);
  const saved = await page.request.put(`/api/units/${id}`, {
    headers,
    data: { unit: edited, revision: view.revision },
  });
  expect(saved.ok()).toBe(true);

  await teacher.update({ beeChosen: true, allStagesOpen: true });
  for (const [index, title] of STAGE_TITLES.entries()) {
    await page.goto(`/units/${id}/stages/${String(index + 1)}`);
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole('alert')).toHaveCount(0);
  }
});

test('Noa’s phone still opens with its brief in the demo, for a student', async ({ page, request }) => {
  const player = await newPlayer(page, request, 'student');
  await player.update({ beeChosen: true });
  for (const id of READY) {
    await page.goto(`/units/${id}/stages/1`);
    await expect(page).toHaveTitle(STAGE_TITLES[0] ?? /./);
  }
  await page.goto('/units/stranger/stages/1');
  await expect(page.getByRole('button', { name: 'בואו נתחיל בחקירה!' })).toBeVisible();
});

test('the four ready-made units, feed included, open the same phone investigation with their own content', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request, 'student');
  await player.update({ beeChosen: true });
  const titles = new Set<string>();
  for (const id of READY) {
    await page.goto(`/units/${id}/stages/1`);
    await expect(
      page.getByRole('button', { name: /בואו נתחיל|רמה מאתגרת|פתחי את הטלפון/ }).first(),
    ).toBeVisible();
    titles.add(await page.getByRole('heading', { level: 1 }).innerText());
  }
  /* Four units, four titles, one page */
  expect(titles.size).toBe(4);
});

test('a teacher asks for a draft on a new topic, reviews it, saves it, and plays all four stages', async ({
  page,
  request,
}) => {
  const teacher = await newPlayer(page, request, 'teacher');
  const { headers } = teacher;
  const generated = await page.request.post('/api/units/generate', {
    headers,
    data: { topic: 'מסעדת רובוטים בחלל', ageGroup: '10-12', lang: 'he' },
  });
  expect(generated.status()).toBe(200);
  const { draft, provider } = (await generated.json()) as {
    draft: Record<string, unknown>;
    provider: string;
  };
  expect(provider).toBe('mock');
  /* Asking saved nothing: the teacher's list holds the four ready-made units only */
  const before = (await (await page.request.get('/api/units', { headers })).json()) as { units: unknown[] };
  expect(before.units).toHaveLength(READY.length);

  const saved = await page.request.post('/api/units', { headers, data: { unit: draft } });
  expect(saved.status()).toBe(201);
  const id = ((await saved.json()) as { unit: { unit: { id: string } } }).unit.unit.id;

  await teacher.update({ beeChosen: true, allStagesOpen: true });
  for (const [index, title] of STAGE_TITLES.entries()) {
    await page.goto(`/units/${id}/stages/${String(index + 1)}`);
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole('alert')).toHaveCount(0);
  }
  await page.goto(`/units/${id}/stages/1`);
  await expect(page.getByRole('heading', { level: 2, name: /.+/ }).first()).toBeVisible();
});

test('a student cannot ask for a draft', async ({ page, request }) => {
  const student = await newPlayer(page, request, 'student');
  const response = await page.request.post('/api/units/generate', {
    headers: student.headers,
    data: { topic: 'נושא כלשהו', ageGroup: '10-12', lang: 'he' },
  });
  expect(response.status()).toBe(403);
});
