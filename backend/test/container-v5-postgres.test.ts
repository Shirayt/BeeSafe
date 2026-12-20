// Section 20, B2 and B3 of docs/phone-catalog.md: the version 5 server on Postgres (UNITS_V5), on PGlite with the real
// migrations. The database starts as production has it (the version 4 ready-made units) and is converted with the real
// tool, then the server is started, used through its HTTP API, and started again.
import { randomBytes } from 'node:crypto';
import type { UnitViewV5, UserRole } from '@beesafe/shared';
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { applyConversion, planConversion, v4Baseline } from '../scripts/convert-units-v5.ts';
import { createApp } from '../src/app.ts';
import { sessionDigest } from '../src/auth/digests.ts';
import { loadConfig } from '../src/config/env.ts';
import { loadReadyContent } from '../src/content/ready-content.ts';
import { loadReadyContentV5 } from '../src/content/ready-content-v5.ts';
import { createContainer } from '../src/container.ts';
import { createV5Container } from '../src/container-v5.ts';
import { syncReadyContent } from '../src/repositories/postgres/sync-ready-content.ts';
import { CLIENT_ORIGIN, errorOf, memoryLogger } from './fixtures/app.ts';
import { exampleDraft } from './fixtures/app-v5.ts';
import { emptyTables, migratedDatabase, pgliteDb, pgliteTransactionalDb } from './fixtures/pglite.ts';
import { ME, OTHER } from './fixtures/services.ts';

const PRODUCTION = ['stranger', 'bully', 'share', 'feed'];
const pg = await migratedDatabase();
const db = pgliteDb(pg);
const v4 = await loadReadyContent(undefined, undefined, { hideDevUnits: true });
const v5 = await loadReadyContentV5();

const translations = () =>
  db.query(
    `select unit_id, lang, template_version, content::text as content,
            to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as updated_at
     from unit_translations order by unit_id, lang`,
  );

async function convert() {
  const targets = { units: v5.units, translations: v5.translations, idMaps: {}, baseline: v4Baseline(v4) };
  const { plan } = await planConversion(db, targets, 'db.test');
  await applyConversion(pgliteTransactionalDb(pg), plan, targets);
}

/** The server as it starts on UNITS_V5, over the test database, with two teachers signed in */
async function start() {
  const { logger, lines } = memoryLogger();
  const container = await createV5Container({}, logger, { db });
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
    return 'beesafe=' + token;
  }
  const app = createApp({
    config: { CLIENT_ORIGIN, TRUST_PROXY_HOPS: 0, UNITS_V5: true },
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
  await syncReadyContent(db, v4);
});

describe('the settings', () => {
  test('UNITS_V5 needs Postgres, and is never started with the demo', () => {
    const postgres = { DATA_STORE: 'supabase', DATABASE_URL: 'postgres://u:p@db.example:5432/postgres' };
    expect(loadConfig({ ...postgres, UNITS_V5: 'true' }).UNITS_V5).toBe(true);
    expect(loadConfig({}).UNITS_V5).toBe(false);
    expect(() => loadConfig({ UNITS_V5: 'true' })).toThrow(/UNITS_V5 keeps its data in Postgres/);
    expect(() => loadConfig({ ...postgres, UNITS_V5: 'true', UNITS_V5_DEMO: 'true' })).toThrow(/two modes/);
  });

  test('the live container refuses UNITS_V5, so its version 4 sync never runs on a converted database', async () => {
    await expect(
      createContainer({ DATA_STORE: 'memory', DATA_FILE: '', UNITS_V5: true }, memoryLogger().logger),
    ).rejects.toThrow(/createV5Container/);
  });

  test('without a database it does not start', async () => {
    await expect(createV5Container({ DATA_STORE: 'memory' }, memoryLogger().logger)).rejects.toThrow(
      /needs DATA_STORE=supabase and DATABASE_URL/,
    );
  });
});

describe('before the conversion', () => {
  test('it starts, serves no ready-made unit, says why, and writes nothing', async () => {
    const before = await translations();
    const { container, lines, teacher } = await start();
    expect(container.readyUnitIds).toEqual([]);
    expect(unitsOf(await teacher.get('/api/units').expect(200))).toEqual([]);
    expect(JSON.stringify(lines)).toMatch(/not version 5 yet/);
    expect(JSON.stringify(lines)).toMatch(/Run the conversion/);
    expect(await translations()).toEqual(before);
  });
});

describe('in production, every reviewed document must be ready', () => {
  const production = () =>
    createV5Container({ NODE_ENV: 'production', LOGIN_ID_HMAC_KEY: 'k'.repeat(64) }, memoryLogger().logger, {
      db,
    });

  test('before the conversion it does not start, and names the eight documents', async () => {
    await expect(production()).rejects.toThrow(/8 of the 8 reviewed version 5 documents are not ready/);
  });

  test('one translation left out (no longer approved) is enough to stop it, and it says which', async () => {
    await convert();
    await db.query(`update unit_translations set status = 'draft' where unit_id = 'bully' and lang = 'ar'`);
    await expect(production()).rejects.toThrow(/1 of the 8 .*\(bully\/ar\)/);
  });

  test('after the whole conversion nothing is missing, so nothing is said', async () => {
    await convert();
    const { logger, lines } = memoryLogger();
    await createV5Container({}, logger, { db });
    expect(JSON.stringify(lines)).not.toMatch(/not ready in the database/);
  });

  test('outside production it starts, and warns with the same list', async () => {
    await convert();
    await db.query(`update unit_translations set status = 'draft' where unit_id = 'share' and lang = 'he'`);
    const { logger, lines } = memoryLogger();
    await createV5Container({}, logger, { db });
    expect(JSON.stringify(lines)).toMatch(/not ready in the database \(.*share\/he/);
  });
});

describe('after the conversion', () => {
  beforeEach(convert);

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

  test('a restart writes nothing: the converted rows stay exactly as the conversion left them', async () => {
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
