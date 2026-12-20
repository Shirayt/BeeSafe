// The migration that gives every class an owner, on a database that already has classes.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest';
import { migratedDatabase, migrationSql } from '../fixtures/pglite.ts';

const MIGRATION = '20261219120000_class_ownership.sql';
const ORG = '10000000-0000-4000-8000-000000000001';
const CLASS = '20000000-0000-4000-8000-000000000001';
const OTHER_CLASS = '20000000-0000-4000-8000-000000000002';
const TEACHER = '30000000-0000-4000-8000-000000000001';
const SECOND_TEACHER = '30000000-0000-4000-8000-000000000002';
const STUDENT = '30000000-0000-4000-8000-000000000003';

/** A database as it was before the migration, with an organization, two teachers and a student */
async function before(): Promise<PGlite> {
  const pg = await migratedDatabase(undefined, { stopBefore: MIGRATION });
  await addPeople(pg);
  return pg;
}

async function addPeople(pg: PGlite): Promise<void> {
  await pg.exec(`insert into organizations(id, name, type) values ('${ORG}', 'School', 'school');
    insert into players(id, role) values
      ('${TEACHER}', 'teacher'), ('${SECOND_TEACHER}', 'teacher'), ('${STUDENT}', 'student')`);
}

async function addClass(pg: PGlite, classId: string, ...members: string[]): Promise<void> {
  await pg.query('insert into classes(id, organization_id, name) values ($1, $2, $3)', [classId, ORG, 'A']);
  for (const playerId of members)
    await pg.query('insert into class_members(class_id, player_id) values ($1, $2)', [classId, playerId]);
}

const endMembership = (pg: PGlite, playerId: string) =>
  pg.query('update class_members set left_at = now() where player_id = $1', [playerId]);

const hasOwnerColumn = async (pg: PGlite) =>
  (
    await pg.query(
      "select 1 from information_schema.columns where table_name = 'classes' and column_name = 'owner_id'",
    )
  ).rows.length > 0;

describe('a class without exactly one active teacher stops the migration, which then changes nothing', () => {
  let pg: PGlite;
  let sql: string;
  beforeAll(async () => {
    pg = await before();
    sql = await migrationSql(MIGRATION);
  }, 15000);
  afterEach(async () => {
    await pg.exec('rollback; truncate organizations, players cascade');
    await addPeople(pg);
  });
  afterAll(() => pg.close());

  test.each([
    ['two teachers', 2, [TEACHER, SECOND_TEACHER], null],
    ['only students', 0, [STUDENT], null],
    ['no members', 0, [], null],
    ['a teacher who left', 0, [TEACHER, STUDENT], TEACHER],
  ])('%s', async (_case, teachers, members, left) => {
    await addClass(pg, CLASS, ...members);
    if (left) await endMembership(pg, left);
    /* A good class beside it is not reported */
    await addClass(pg, OTHER_CLASS, TEACHER);
    await expect(pg.exec(sql)).rejects.toThrow(
      new RegExp(`exactly one active teacher: ${CLASS} \\(${String(teachers)} teachers\\)$`),
    );
    await pg.exec('rollback');
    expect(await hasOwnerColumn(pg)).toBe(false);
  });

  test('an archived class is checked too', async () => {
    await addClass(pg, CLASS);
    await pg.exec('update classes set archived_at = now()');
    await expect(pg.exec(sql)).rejects.toThrow(CLASS);
  });
});

test('each class gets its one active teacher as owner, and the database keeps the owner a teacher', async () => {
  const pg = await before();
  try {
    /* A teacher who left does not count */
    await addClass(pg, CLASS, SECOND_TEACHER);
    await endMembership(pg, SECOND_TEACHER);
    await pg.query('insert into class_members(class_id, player_id) values ($1, $2), ($1, $3)', [
      CLASS,
      TEACHER,
      STUDENT,
    ]);
    await addClass(pg, OTHER_CLASS, SECOND_TEACHER);
    await pg.exec(await migrationSql(MIGRATION));

    expect((await pg.query('select id, owner_id from classes order by id')).rows).toEqual([
      { id: CLASS, owner_id: TEACHER },
      { id: OTHER_CLASS, owner_id: SECOND_TEACHER },
    ]);
    const change = (statement: string, playerId: string) => pg.query(statement, [playerId]);
    await expect(change('update classes set owner_id = $1', STUDENT)).rejects.toMatchObject({
      code: '23503',
    });
    for (const statement of [
      "update players set role = 'student' where id = $1",
      'update players set role = null where id = $1',
      'delete from players where id = $1',
    ])
      await expect(change(statement, TEACHER)).rejects.toMatchObject({ code: '23001' });
    await expect(
      pg.query('insert into classes(organization_id, name) values ($1, $2)', [ORG, 'No owner']),
    ).rejects.toMatchObject({ code: '23502' });
  } finally {
    await pg.close();
  }
}, 15000);
