// Exercise startup and the unit API on PGlite with the real migrations and the reviewed v5 catalog.
import { randomBytes } from 'node:crypto';
import type { UnitViewV5, UserRole } from '@beesafe/shared';
import request from 'supertest';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createApp } from '../src/app.ts';
import { sessionDigest } from '../src/auth/digests.ts';
import { loadReadyContentV5 } from '../src/content/ready-content-v5.ts';
import { createContainer } from '../src/container.ts';
import { CLIENT_ORIGIN, errorOf, memoryLogger } from './fixtures/app.ts';
import { exampleDraft } from './fixtures/app-v5.ts';
import { emptyTables, migratedDatabase, pgliteDb } from './fixtures/pglite.ts';
import { seedContent } from './fixtures/seed-content.ts';
import { ME, OTHER } from './fixtures/services.ts';

const PRODUCTION = ['stranger', 'bully', 'share', 'feed'];
const pg = await migratedDatabase();
const db = pgliteDb(pg);
const v5 = await loadReadyContentV5();

const translations = () =>
  db.query(
    `select unit_id, lang, template_version, content::text as content,
            to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as updated_at
     from unit_translations order by unit_id, lang`,
  );

/** Start the server against the test database and sign in two teachers. */
async function start(settings: Parameters<typeof createContainer>[0] = {}) {
  const { logger, lines } = memoryLogger();
  const container = await createContainer(settings, logger, { db });
  const { players, accounts, sessions } = container.repositories;
  async function signIn(playerId: string, role: UserRole) {
    await players.findOrCreate(playerId);
    await accounts.save({
      playerId,
      role,
      displayName: role,
      authUserId: playerId,
      isActive: true,
      addressForm: 'neutral',
    });
    const token = randomBytes(32).toString('base64url');
    await sessions.create(sessionDigest(token), playerId, new Date());
    return (settings.NODE_ENV === 'production' ? '__Host-beesafe=' : 'beesafe=') + token;
  }
  const app = createApp({
    config: { CLIENT_ORIGIN, TRUST_PROXY_HOPS: 0 },
    container,
    logger,
  });
  const as = (cookie: string) => ({
    get: (path: string) => request(app).get(path).set('Cookie', cookie).set('Origin', CLIENT_ORIGIN),
    post: (path: string) => request(app).post(path).set('Cookie', cookie).set('Origin', CLIENT_ORIGIN),
    put: (path: string) => request(app).put(path).set('Cookie', cookie).set('Origin', CLIENT_ORIGIN),
  });
  return {
    container,
    lines,
    teacher: as(await signIn(ME, 'teacher')),
    otherTeacher: as(await signIn(OTHER, 'teacher')),
  };
}

const unitOf = (response: { body: unknown }) => (response.body as { unit: UnitViewV5 }).unit;
const unitsOf = (response: { body: unknown }) => (response.body as { units: UnitViewV5[] }).units;

beforeEach(async () => {
  await emptyTables(pg);
});

describe('the settings', () => {
  test('without a database it does not start', async () => {
    await expect(createContainer({ DATA_STORE: 'supabase' }, memoryLogger().logger)).rejects.toThrow(
      /DATA_STORE=supabase needs DATABASE_URL/,
    );
  });
});

describe('with an empty catalog', () => {
  test('it starts, serves no ready-made unit, says why, and writes nothing', async () => {
    const before = await translations();
    const { container, lines, teacher } = await start();
    expect(container.readyUnitIds).toEqual([]);
    expect(unitsOf(await teacher.get('/api/units').expect(200))).toEqual([]);
    expect(JSON.stringify(lines)).toMatch(/reviewed version 5 documents are not ready/);
    expect(JSON.stringify(lines)).toMatch(/Load the reviewed translations/);
    expect(await translations()).toEqual(before);
  });
});

describe('in production, every reviewed document must be ready', () => {
  const production = () =>
    createContainer({ NODE_ENV: 'production', LOGIN_ID_HMAC_KEY: 'k'.repeat(64) }, memoryLogger().logger, {
      db,
    });

  test('with an empty catalog it does not start, and names the eight documents', async () => {
    await expect(production()).rejects.toThrow(/8 of the 8 reviewed version 5 documents are not ready/);
  });

  test('one translation left out (no longer approved) is enough to stop it, and it says which', async () => {
    await seedContent(db, v5);
    await db.query(`update unit_translations set status = 'draft' where unit_id = 'bully' and lang = 'ar'`);
    await expect(production()).rejects.toThrow(/1 of the 8 .*\(bully\/ar\)/);
  });

  test('with the seeded catalog nothing is missing, so nothing is said', async () => {
    await seedContent(db, v5);
    const { logger, lines } = memoryLogger();
    await createContainer({}, logger, { db });
    expect(JSON.stringify(lines)).not.toMatch(/not ready in the database/);
  });

  test('OpenAI works in production only when chat is enabled', async () => {
    await seedContent(db, v5);
    const settings = {
      NODE_ENV: 'production',
      DATA_STORE: 'supabase',
      SUPABASE_URL: 'https://example.invalid',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      LOGIN_ID_HMAC_KEY: '0'.repeat(64),
      QUEENB_CHAT_PROVIDER: 'openai',
      OPENAI_API_KEY: 'test-key-not-real',
    } as const;
    const message = { message: 'שאלת בדיקה סינתטית מספר שבע', lang: 'he', place: { kind: 'closet' } };
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
      Response.json({
        status: 'completed',
        output: [{ type: 'message', content: [{ type: 'output_text', text: 'זו תשובת ניסיון.' }] }],
      }),
    );
    vi.stubGlobal('fetch', fetch);
    try {
      const disabled = await start(settings);
      await disabled.teacher.post('/api/queenb/chat').send(message).expect(503);
      expect(fetch).not.toHaveBeenCalled();

      const enabled = await start({ ...settings, QUEENB_CHAT_ENABLED: true });
      await enabled.teacher.post('/api/queenb/chat').send(message).expect(200, { reply: 'זו תשובת ניסיון.' });
      expect(fetch).toHaveBeenCalledTimes(1);
      const [endpoint, options] = fetch.mock.calls[0] ?? [];
      expect(endpoint).toBe('https://api.openai.com/v1/responses');
      expect(options?.method).toBe('POST');
      expect(options?.body).toContain('"store":false');
      expect(JSON.stringify(enabled.lines)).not.toContain(settings.OPENAI_API_KEY);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('outside production it starts, and warns with the same list', async () => {
    await seedContent(db, v5);
    await db.query(`update unit_translations set status = 'draft' where unit_id = 'share' and lang = 'he'`);
    const { logger, lines } = memoryLogger();
    await createContainer({}, logger, { db });
    expect(JSON.stringify(lines)).toMatch(/not ready in the database \(.*share\/he/);
  });
});

describe('with the reviewed catalog', () => {
  beforeEach(() => seedContent(db, v5));

  test('serves the four ready-made units as version 5 documents, in Hebrew and Arabic', async () => {
    const { container, teacher } = await start();
    expect(container.readyUnitIds).toEqual(PRODUCTION);
    const listed = unitsOf(await teacher.get('/api/units').expect(200));
    expect(listed.map(({ unit }) => unit.id)).toEqual(PRODUCTION);
    for (const lang of ['he', 'ar'])
      for (const id of PRODUCTION) {
        const view = unitOf(await teacher.get(`/api/units/${id}?lang=${lang}`).expect(200));
        const expected = [...v5.units, ...v5.translations].find(
          (unit) => unit.id === id && unit.lang === lang,
        );
        expect(view.unit).toEqual(expected);
      }
  });

  test('a restart leaves the ready catalogue rows identical', async () => {
    const before = await translations();
    await start();
    await start();
    expect(await translations()).toEqual(before);
  });

  test("a teacher's draft survives a restart, stays private, and an edit from an old revision is refused", async () => {
    const first = await start();
    const created = unitOf(
      await first.teacher
        .post('/api/units')
        .send({ unit: exampleDraft('unit-minimal') })
        .expect(201),
    );

    const second = await start();
    const reread = unitOf(await second.teacher.get(`/api/units/${created.unit.id}`).expect(200));
    expect(reread).toEqual(created);
    expect(unitsOf(await second.teacher.get('/api/units').expect(200)).map(({ unit }) => unit.id)).toEqual([
      ...PRODUCTION,
      created.unit.id,
    ]);
    await second.otherTeacher.get(`/api/units/${created.unit.id}`).expect(404);

    const edited = unitOf(
      await second.teacher
        .put(`/api/units/${created.unit.id}`)
        .send({ unit: { ...exampleDraft('unit-minimal'), title: 'A new title' }, revision: created.revision })
        .expect(200),
    );
    const stale = await first.teacher
      .put(`/api/units/${created.unit.id}`)
      .send({
        unit: { ...exampleDraft('unit-minimal'), title: 'From the old tab' },
        revision: created.revision,
      })
      .expect(409);
    expect(errorOf(stale).code).toBe('unit_changed');

    const third = await start();
    expect(unitOf(await third.teacher.get(`/api/units/${created.unit.id}`).expect(200))).toEqual(edited);
  });

  test('generates a draft with the mock and saves nothing until the teacher does', async () => {
    const { teacher } = await start();
    const generated = await teacher
      .post('/api/units/generate')
      .send({ topic: 'הונאות במשחקי רשת', ageGroup: '10-12', lang: 'he' })
      .expect(200);
    expect(generated.body).toMatchObject({ draft: expect.any(Object) as unknown });
    expect(unitsOf(await teacher.get('/api/units').expect(200)).map(({ unit }) => unit.id)).toEqual(
      PRODUCTION,
    );
  });
});
