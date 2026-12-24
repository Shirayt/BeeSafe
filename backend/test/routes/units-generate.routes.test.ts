// POST /api/units/generate with the mock provider. A teacher asks, a draft comes back, and
// nothing is saved until the teacher saves it with POST /api/units like any draft.
import { GENERATION_LIMITS, checkDraftV5, type GenerateUnitResponse, type UnitViewV5 } from '@beesafe/shared';
import request from 'supertest';
import { describe, expect, test } from 'vitest';
import { GenerationLimits } from '../../src/generation/limits.ts';
import type { GenerationProvider } from '../../src/generation/provider.ts';
import { CLIENT_ORIGIN, errorOf } from '../fixtures/app.ts';
import { testAppV5 } from '../fixtures/app-v5.ts';

const BODY = { topic: 'מסעדת רובוטים בחלל', ageGroup: '10-12', lang: 'he' };

async function setUp(generation?: Parameters<typeof testAppV5>[0]) {
  const app = await testAppV5(generation);
  const post = (cookie: string, path: string, body?: unknown) =>
    request(app.app)
      .post(path)
      .set('Cookie', cookie)
      .set('Origin', CLIENT_ORIGIN)
      .send(body as object);
  return {
    ...app,
    generate: (body: unknown = BODY, cookie = app.teacherCookie) => post(cookie, '/api/units/generate', body),
    create: (unit: unknown) => post(app.teacherCookie, '/api/units', { unit }),
    list: (cookie = app.teacherCookie) =>
      request(app.app).get('/api/units').set('Cookie', cookie).set('Origin', CLIENT_ORIGIN),
  };
}
const answer = (response: { body: unknown }) => response.body as GenerateUnitResponse;

describe('who may ask', () => {
  test('a signed-out visitor is refused, a student is 403 teacher_required, a teacher is answered', async () => {
    const { app, generate, studentCookie } = await setUp();
    await request(app).post('/api/units/generate').set('Origin', CLIENT_ORIGIN).send(BODY).expect(401);
    const refused = await generate(BODY, studentCookie).expect(403);
    expect(errorOf(refused).code).toBe('teacher_required');
    await generate().expect(200);
  });

  test('the generation route returns 503 when the provider is unavailable', async () => {
    const { app, teacherCookie } = await testAppV5(undefined, {
      settings: { GENERATION_PROVIDER: 'unregistered' },
    });
    const response = await request(app)
      .post('/api/units/generate')
      .set('Cookie', teacherCookie)
      .set('Origin', CLIENT_ORIGIN)
      .send(BODY);
    expect(response.status).toBe(503);
  });
});

describe('a draft', () => {
  test.each([
    ['he', 'משחקי מחשב עם זרים'],
    ['ar', 'الألعاب على الإنترنت مع الغرباء'],
  ] as const)(
    'comes back in %s, valid, unsaved and ready to save through the ordinary flow',
    async (lang, topic) => {
      const { generate, create, list, teacherCookie, readyUnitIds } = await setUp();
      const before = (await list().expect(200)).body as { units: UnitViewV5[] };
      const { draft, advice, attempts, provider } = answer(
        await generate({ ...BODY, lang, topic, ageGroup: '16-18', objectives: ['לזהות לחץ'] }).expect(200),
      );
      expect(draft.lang).toBe(lang);
      expect(attempts).toBe(1);
      expect(provider).toBe('mock');
      expect(Array.isArray(advice)).toBe(true);
      expect(checkDraftV5(draft)).toMatchObject({ ok: true });
      /* Nothing was written: the list is as it was, and the ready-made units are the same four */
      const after = (await list().expect(200)).body as { units: UnitViewV5[] };
      expect(after.units.map(({ unit }) => unit.id)).toEqual(before.units.map(({ unit }) => unit.id));
      expect(after.units).toHaveLength(readyUnitIds.length);
      /* The teacher reviews it, then saves it as any draft: it gets an ID and is the teacher's own, in draft */
      const saved = (await create(draft).expect(201)).body as { unit: UnitViewV5 };
      expect(saved.unit).toMatchObject({ mine: true, status: 'draft' });
      expect(readyUnitIds).not.toContain(saved.unit.unit.id);
      expect(teacherCookie).toBeTruthy();
    },
  );

  test('does not write to the database: every repository is as it was after generating', async () => {
    const { generate, repositories, ids } = await setUp();
    const snapshot = async () =>
      JSON.stringify([
        await repositories.scores.listByPlayers([ids.teacher, ids.student]),
        await repositories.assignments.listActiveByStudent(ids.student),
        await repositories.players.findById(ids.teacher),
      ]);
    const before = await snapshot();
    await generate().expect(200);
    expect(await snapshot()).toBe(before);
  });
});

describe('what the teacher may ask', () => {
  test.each([
    ['no topic', { ...BODY, topic: undefined }],
    ['a topic that is too short', { ...BODY, topic: 'ab' }],
    ['a topic that is too long', { ...BODY, topic: 'x'.repeat(GENERATION_LIMITS.topic.max + 1) }],
    ['an age group that does not exist', { ...BODY, ageGroup: '5-7' }],
    ['a language that cannot be generated', { ...BODY, lang: 'fr' }],
    ['a field of the unit smuggled in', { ...BODY, unit: { id: 'stranger' } }],
    ['too many objectives', { ...BODY, objectives: ['a', 'b', 'c', 'd', 'e', 'f'] }],
    ['an address in the topic', { ...BODY, topic: 'ראו https://example.com לפרטים' }],
    ['a phone number in the instructions', { ...BODY, instructions: 'התקשרו 050-123-4567 מחר' }],
    [
      'instructions that are too long',
      { ...BODY, instructions: 'x'.repeat(GENERATION_LIMITS.instructions + 1) },
    ],
  ])('%s is 400 invalid_request', async (_name, body) => {
    const { generate } = await setUp();
    expect(errorOf(await generate(body).expect(400)).code).toBe('invalid_request');
  });
});

describe('when generation cannot succeed', () => {
  const brokenProvider: GenerationProvider = {
    name: 'broken',
    complete: () => Promise.resolve('{"templateVersion":5}'),
  };

  test('exhausted attempts are 502 generation_failed with problems, and nothing is returned as a draft', async () => {
    const { generate, lines } = await setUp({ provider: brokenProvider, maxAttempts: 2 });
    const response = await generate().expect(502);
    expect(errorOf(response)).toMatchObject({ code: 'generation_failed' });
    expect(response.body).not.toHaveProperty('draft');
    const details = errorOf(response).details as { attempts: number; reason: string; problems: unknown[] };
    expect(details).toMatchObject({ attempts: 2, reason: 'invalid' });
    expect(details.problems.length).toBeGreaterThan(0);
    /* The topic is nowhere in the log */
    expect(JSON.stringify(lines)).not.toContain('רובוטים');
  });

  test('a slow provider is 504 generation_timeout', async () => {
    const slow: GenerationProvider = { name: 'slow', complete: () => new Promise<string>(() => undefined) };
    const { generate } = await setUp({ provider: slow, maxAttempts: 1, timeoutMs: 20 });
    expect(errorOf(await generate().expect(504)).code).toBe('generation_timeout');
  });

  test('too many requests are 429 generation_rate_limited with when to try again', async () => {
    const { generate } = await setUp({
      limits: new GenerationLimits({ perTeacher: 1, windowMs: 60_000, concurrent: 5 }),
    });
    await generate().expect(200);
    const limited = await generate().expect(429);
    expect(errorOf(limited).code).toBe('generation_rate_limited');
    expect(errorOf(limited).details).toMatchObject({ reason: 'hourly_limit' });
  });
});
