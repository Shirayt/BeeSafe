// Step 9b of docs/phone-catalog.md: POST /api/units/validate. It reads and saves nothing.
import { readFileSync } from 'node:fs';
import type { ValidateUnitResponse } from '@beesafe/shared';
import { request as httpRequest } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Express } from 'express';
import request from 'supertest';
import { describe, expect, test } from 'vitest';
import { CLIENT_ORIGIN, errorOf, testApp } from '../fixtures/app.ts';

const PRODUCTION = ['stranger', 'bully', 'share', 'feed'] as const;
const LANGUAGES = ['he', 'ar'] as const;
const document = (lang: string, id: string): Record<string, unknown> =>
  JSON.parse(
    readFileSync(new URL(`../../content/${lang}/v5-units/${id}.json`, import.meta.url), 'utf8'),
  ) as Record<string, unknown>;
/** What a teacher or the AI writes: a production document without what the site sets */
const draft = (lang: string, id: string): Record<string, unknown> => {
  const { id: _id, n: _n, demo: _demo, mine: _mine, ...rest } = document(lang, id);
  return rest;
};
const post = async (path = '/api/units/validate') => {
  const { app, meCookie, studentCookie, repositories } = await testApp();
  const as = (cookie: string) => (body: unknown) =>
    request(app)
      .post(path)
      .set('Cookie', cookie)
      .set('Origin', CLIENT_ORIGIN)
      .send(body as object);
  return { app, repositories, teacher: as(meCookie), student: as(studentCookie), meCookie, studentCookie };
};
const answer = (response: { body: unknown }) => response.body as ValidateUnitResponse;

describe('POST /api/units/validate', () => {
  test.each(PRODUCTION.flatMap((id) => LANGUAGES.map((lang) => [id, lang] as const)))(
    'accepts the production unit %s in %s once the site-set fields are removed',
    async (id, lang) => {
      const { teacher } = await post();
      const result = answer(await teacher({ unit: draft(lang, id) }).expect(200));
      expect(result.problems).toEqual([]);
      expect(result.ok).toBe(true);
      expect(Array.isArray(result.advice)).toBe(true);
    },
  );

  test('gives the advice for a valid draft: Noa keeps her distractors, the other units have none', async () => {
    const { teacher } = await post();
    const noa = answer(await teacher({ unit: draft('he', 'stranger') }).expect(200));
    expect(noa.advice.filter(({ code }) => code === 'unused-clue')).toHaveLength(6);
    const bully = answer(await teacher({ unit: draft('he', 'bully') }).expect(200));
    expect(bully.advice).toEqual([]);
  });

  test.each(['id', 'n', 'demo', 'mine', 'rich'])(
    'refuses the server-controlled field "%s"',
    async (field) => {
      const { teacher } = await post();
      const result = answer(
        await teacher({ unit: { ...draft('he', 'bully'), [field]: field === 'n' ? 1 : 'x' } }).expect(200),
      );
      expect(result.ok).toBe(false);
      expect(result.problems).toEqual([{ path: field, code: 'unknown-field', params: {} }]);
      expect(result.advice).toEqual([]);
    },
  );

  test('the whole production document, as it is stored, is not a draft', async () => {
    const { teacher } = await post();
    const result = answer(await teacher({ unit: document('he', 'bully') }).expect(200));
    expect(result.ok).toBe(false);
    expect(result.problems.map(({ path }) => path).sort()).toEqual(['demo', 'id', 'n']);
  });

  test('answers 200 with the problems of an invalid draft, at their paths, and no advice', async () => {
    const { teacher } = await post();
    const broken = draft('he', 'feed');
    delete broken.s4;
    const [first] = (broken.s1 as { items: { type: string }[] }).items;
    if (first) first.type = 'nonsense';
    const result = answer(await teacher({ unit: broken }).expect(200));
    expect(result.ok).toBe(false);
    expect(result.advice).toEqual([]);
    expect(result.problems.map(({ path }) => path)).toEqual(expect.arrayContaining(['s4']));
    expect(result.problems.some(({ path }) => path.startsWith('s1.items.0'))).toBe(true);
  });

  test.each([
    ['a string', 'hello'],
    ['a list', []],
    ['null', null],
    ['an empty object', {}],
  ])('a draft that is %s is a problem, not an error', async (_name, unit) => {
    const { teacher } = await post();
    const result = answer(await teacher({ unit }).expect(200));
    expect(result.ok).toBe(false);
    expect(result.problems.length).toBeGreaterThan(0);
  });

  test('a request with no unit is a 400', async () => {
    const { teacher } = await post();
    const response = await teacher({}).expect(400);
    expect(errorOf(response)).toMatchObject({ code: 'invalid_request' });
  });

  test('needs a session, and a teacher', async () => {
    const { app, student } = await post();
    await request(app).post('/api/units/validate').send({ unit: {} }).expect(401);
    const refused = await student({ unit: draft('he', 'bully') }).expect(403);
    expect(errorOf(refused).code).toBe('teacher_required');
  });

  test('reads a draft over the general 100 kB limit, up to its own', async () => {
    const { app, meCookie } = await post();
    const send = (padding: number) =>
      request(app)
        .post('/api/units/validate')
        .set('Cookie', meCookie)
        .set('Origin', CLIENT_ORIGIN)
        .set('Content-Type', 'application/json')
        .send(`${JSON.stringify({ unit: draft('ar', 'stranger') })}${' '.repeat(padding)}`);
    const ok = answer(await send(150_000).expect(200));
    expect(ok.ok).toBe(true);
  });

  test.each([
    '/api/units/validate/',
    '/api/units/validate?x=1',
    '/API/Units/Validate',
    '/api/units/validate/?x=1',
  ])('the same limit and checks apply to %s', async (path) => {
    const { app, meCookie, studentCookie } = await post();
    const send = (cookie: string, padding: number) =>
      request(app)
        .post(path)
        .set('Cookie', cookie)
        .set('Origin', CLIENT_ORIGIN)
        .set('Content-Type', 'application/json')
        .send(`${JSON.stringify({ unit: draft('ar', 'stranger') })}${' '.repeat(padding)}`);
    expect(answer(await send(meCookie, 150_000).expect(200)).ok).toBe(true);
    await send(studentCookie, 0).expect(403);
  });

  test('saves nothing and changes no unit', async () => {
    const { app, teacher, meCookie } = await post();
    const list = async (): Promise<unknown> =>
      (
        await request(app)
          .get('/api/units?lang=he')
          .set('Cookie', meCookie)
          .set('Origin', CLIENT_ORIGIN)
          .expect(200)
      ).body as unknown;
    const before = await list();
    await teacher({ unit: draft('he', 'bully') }).expect(200);
    expect(await list()).toEqual(before);
  });

  /*
   * The size limits, checked on a real socket with the whole body sent. The server reads a refused body off before it answers,
   * so a client that sends all of it always gets the 413 (supertest could be cut off by the connection closing mid-upload)
   */
  describe('the size limits answer exactly 413 payload_too_large', () => {
    const send = async (app: Express, path: string, cookie: string, bytes: number) => {
      const server = app.listen(0);
      try {
        const { port } = server.address() as AddressInfo;
        const body = JSON.stringify({ unit: { title: 'x'.repeat(bytes) } });
        return await new Promise<{ status: number; body: unknown }>((resolve, reject) => {
          const req = httpRequest(
            {
              port,
              path,
              method: 'POST',
              agent: false,
              headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body),
                Connection: 'close',
                Cookie: cookie,
                Origin: CLIENT_ORIGIN,
              },
            },
            (res) => {
              let text = '';
              res.on('data', (chunk: Buffer) => (text += chunk.toString()));
              res.on('end', () => {
                resolve({ status: res.statusCode ?? 0, body: JSON.parse(text) as unknown });
              });
            },
          );
          req.on('error', reject);
          req.end(body);
        });
      } finally {
        server.close();
        server.closeAllConnections();
      }
    };

    test.each(['/api/units/validate', '/api/units/validate/', '/API/units/validate?x=1'])(
      'the validation route %s: over 512 kB',
      async (path) => {
        const { app, meCookie } = await testApp();
        const response = await send(app, path, meCookie, 600_000);
        expect(response.status).toBe(413);
        expect(errorOf(response).code).toBe('payload_too_large');
      },
    );

    test('everywhere else: over 100 kB', async () => {
      const { app, meCookie } = await testApp();
      const response = await send(app, '/api/units/generate', meCookie, 150_000);
      expect(response.status).toBe(413);
      expect(errorOf(response).code).toBe('payload_too_large');
    });

    test('the validation route reads 150 kB (over the general limit): it is answered, not refused for its size', async () => {
      const { app, meCookie } = await testApp();
      const response = await send(app, '/api/units/validate', meCookie, 150_000);
      expect(response.status).toBe(200);
      expect((response.body as ValidateUnitResponse).ok).toBe(false);
    });

    test('a student is refused by role, not read', async () => {
      const { app, studentCookie } = await testApp();
      const response = await send(app, '/api/units/validate', studentCookie, 150_000);
      expect(response.status).toBe(403);
      expect(errorOf(response).code).toBe('teacher_required');
    });
  });
});
