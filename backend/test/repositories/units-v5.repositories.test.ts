// Step 9c.2 of docs/phone-catalog.md: version 5 units saved and read back, on storage of their own (memory, and PGlite with
// the real migrations). Nothing here touches the live version 4 repositories, and a test checks they are unaffected.
import { join } from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import { loadReadyContent } from '../../legacy/content/ready-content.ts';
import { FileStore } from '../../src/repositories/local/file-store.ts';
import { LocalUnitsV5Repository } from '../../src/repositories/local/local-units-v5.repository.ts';
import { createPostgresRepositories } from '../../legacy/repositories/postgres/create-postgres-repositories.ts';
import { PostgresUnitsV5Repository } from '../../src/repositories/postgres/postgres-units-v5.repository.ts';
import { syncReadyContent } from '../../legacy/repositories/postgres/sync-ready-content.ts';
import { content } from '../fixtures/content.ts';
import { emptyTables, migratedDatabase, pgliteDb } from '../fixtures/pglite.ts';
import { unitsV5RepositoryContract } from './contracts/units-v5.contract.ts';
import { PLAYER_1, PLAYER_2 } from './contracts/setup.ts';
import { draftV5 } from '../fixtures/units-v5.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';

const pg = await migratedDatabase();
const db = pgliteDb(pg);
const warn = vi.fn();

const postgres = async () => {
  await emptyTables(pg);
  await syncReadyContent(db, content);
  await db.query('insert into players (id) values ($1), ($2)', [PLAYER_1, PLAYER_2]);
  warn.mockClear();
  return new PostgresUnitsV5Repository(db, warn);
};

describe('on memory', () => {
  unitsV5RepositoryContract(() => Promise.resolve(new LocalUnitsV5Repository()));
});

test('a local draft survives reopening the file and keeps its edit revision', async () => {
  const file = join(await temporaryFolder(), 'units.json');
  const open = async () => new LocalUnitsV5Repository({}, await FileStore.open(file));
  const created = await (await open()).create({ unit: draftV5(), createdBy: PLAYER_1, source: 'teacher' });

  const reopened = await open();
  expect(await reopened.findById(created.unit.id)).toEqual(created);
  const published = await reopened.publish(created.unit.id, { revision: created.revision });
  expect(published?.status).toBe('approved');
  expect(await (await open()).findById(created.unit.id)).toEqual(published);
});

describe('on Postgres', () => {
  unitsV5RepositoryContract(postgres);

  test('uses the existing tables: a unit row and its translation, saved together as a teacher draft', async () => {
    const units = await postgres();
    const created = await units.create({
      unit: draftV5('stranger', 'ar'),
      createdBy: PLAYER_1,
      source: 'teacher',
    });
    expect(
      await db.query('select source, status, original_lang, created_by, position from units where id = $1', [
        created.unit.id,
      ]),
    ).toEqual([
      { source: 'teacher', status: 'draft', original_lang: 'ar', created_by: PLAYER_1, position: null },
    ]);
    expect(
      await db.query('select lang, template_version, status from unit_translations where unit_id = $1', [
        created.unit.id,
      ]),
    ).toEqual([{ lang: 'ar', template_version: 5, status: 'draft' }]);
  });

  test('an edit changes only the content row: the unit row, its owner and its translation status stay', async () => {
    const units = await postgres();
    const created = await units.create({ unit: draftV5(), createdBy: PLAYER_1, source: 'teacher' });
    const row = () =>
      db.query('select source, status, original_lang, created_by, created_at from units where id = $1', [
        created.unit.id,
      ]);
    const before = await row();
    const updated = await units.update(created.unit.id, {
      unit: draftV5('bully', 'he', 'חדש'),
      expected: { revision: created.revision, status: 'draft' },
    });
    expect(updated?.unit.title).toBe('חדש');
    expect(await row()).toEqual(before);
    expect(
      await db.query('select lang, template_version, status from unit_translations where unit_id = $1', [
        created.unit.id,
      ]),
    ).toEqual([{ lang: 'he', template_version: 5, status: 'draft' }]);
  });

  test('an edit of a unit published meanwhile writes nothing: the status is part of the write', async () => {
    const units = await postgres();
    const created = await units.create({ unit: draftV5(), createdBy: PLAYER_1, source: 'teacher' });
    await db.query(`update units set status = 'approved' where id = $1`, [created.unit.id]);
    expect(
      await units.update(created.unit.id, {
        unit: draftV5('bully', 'he', 'מאוחר'),
        expected: { revision: created.revision, status: 'draft' },
      }),
    ).toBeNull();
    expect((await units.findById(created.unit.id))?.unit.title).toBe(draftV5().title);
    expect((await units.findById(created.unit.id))?.status).toBe('approved');
  });

  test('publishing approves the unit row and its translation together, and never a ready-made unit', async () => {
    const units = await postgres();
    const created = await units.create({ unit: draftV5(), createdBy: PLAYER_1, source: 'teacher' });
    await new Promise((resolve) => setTimeout(resolve, 3));
    await units.publish(created.unit.id, { revision: created.revision });
    expect(
      await db.query(
        `select u.status as unit, t.status as translation from units u join unit_translations t on t.unit_id = u.id
         where u.id = $1`,
        [created.unit.id],
      ),
    ).toEqual([{ unit: 'approved', translation: 'approved' }]);
    const ready = await db.query(`select u.status, t.status as t, t.updated_at::text as at from units u
      join unit_translations t on t.unit_id = u.id where u.id = 'stranger' order by t.lang`);
    const revision = (
      await db.query<{ r: string }>(
        `select to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as r
         from unit_translations where unit_id = 'stranger' limit 1`,
      )
    )[0]?.r;
    expect(await units.publish('stranger', { revision: revision ?? '' })).toBeNull();
    expect(
      await db.query(`select u.status, t.status as t, t.updated_at::text as at from units u
      join unit_translations t on t.unit_id = u.id where u.id = 'stranger' order by t.lang`),
    ).toEqual(ready);
  });

  test('an edit never reaches a ready-made unit, or a unit of version 4', async () => {
    const units = await postgres();
    expect(
      await units.update('stranger', { unit: draftV5(), expected: { revision: 'x', status: 'draft' } }),
    ).toBeNull();
    const [ready] = await db.query<{ revision: string }>(
      `select to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as revision from unit_translations where unit_id = 'bully' and lang = 'he'`,
    );
    expect(
      await units.update('bully', {
        unit: draftV5(),
        expected: { revision: ready?.revision ?? '', status: 'approved' },
      }),
    ).toBeNull();
  });

  test('is atomic: a failure saves neither the unit nor its translation', async () => {
    const units = await postgres();
    const before = await db.query('select count(*)::int as n from units');
    /* A player that does not exist: the unit's foreign key fails, and the translation with it */
    await expect(
      units.create({
        unit: draftV5(),
        createdBy: '0b1f6a1e-5c3d-4e2a-9f10-6a7b8c9d0eff',
        source: 'teacher',
      }),
    ).rejects.toThrow();
    expect(await db.query('select count(*)::int as n from units')).toEqual(before);
    expect(
      await db.query('select count(*)::int as n from unit_translations where template_version = 5'),
    ).toEqual([{ n: 0 }]);
  });

  test('a saved document that stopped fitting the template is reported and left out', async () => {
    const units = await postgres();
    const created = await units.create({ unit: draftV5(), createdBy: PLAYER_1, source: 'teacher' });
    await db.query(`update unit_translations set content = content - 's4' where unit_id = $1`, [
      created.unit.id,
    ]);
    expect(await units.findById(created.unit.id)).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
  });

  test('the live version 4 repositories and the four production units are unaffected', async () => {
    const units = await postgres();
    const live = createPostgresRepositories(db, warn);
    const production = await loadReadyContent(undefined, undefined, { hideDevUnits: true });
    await syncReadyContent(db, production);
    const before = await db.query(
      'select id, source, status from units where source = $1 order by position',
      ['ready'],
    );
    await units.create({ unit: draftV5(), createdBy: PLAYER_1, source: 'teacher' });
    expect(
      await db.query('select id, source, status from units where source = $1 order by position', ['ready']),
    ).toEqual(before);
    /* The ready-made units list exactly as before; the version 5 row is not a version 4 unit, so version 4 leaves it out
       (and says so), which is why nothing serves it before the cutover */
    expect((await live.units.listForPlayer(PLAYER_1)).map(({ unit }) => unit.id)).toEqual(
      production.units.map(({ unit }) => unit.id),
    );
  });
});
