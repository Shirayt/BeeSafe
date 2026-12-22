import { testCatalog } from '../fixtures/services.ts';
import { PostgresUnitsV5Repository } from '../../src/repositories/postgres/postgres-units-v5.repository.ts';
// A rehearsal of the class-ownership migration on a database shaped like the live one (read-only counts taken 2026-12-20:
// one active program, one class with one active teacher and one active student, four ready-made units assigned to it, and
// two inactive players that belong to no class). The migration runs, and the teacher dashboard then works on the result.
import { afterAll, beforeAll, expect, test } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createPostgresSharedRepositories } from '../../src/repositories/postgres/create-postgres-shared-repositories.ts';
import { ClassAssignmentsService } from '../../src/services/class-assignments.service.ts';
import { NotFoundError } from '../../src/errors/app-error.ts';
import { content } from '../fixtures/content.ts';
import { migratedDatabase, migrationSql, pgliteDb } from '../fixtures/pglite.ts';

const MIGRATION = '20261219120000_class_ownership.sql';
const ORG = '10000000-0000-4000-8000-000000000001';
const CLASS = '20000000-0000-4000-8000-000000000001';
const TEACHER = '30000000-0000-4000-8000-000000000001';
const STUDENT = '30000000-0000-4000-8000-000000000002';
const OTHER_TEACHER = '30000000-0000-4000-8000-000000000003';
const UNITS = ['stranger', 'bully', 'share', 'feed'];

let pg: PGlite;

const ready = (id: string) => {
  const found = content.units.find((unit) => unit.id === id);
  if (!found) throw new Error(`The ready-made unit ${id} is missing`);
  return found;
};

beforeAll(async () => {
  pg = await migratedDatabase(undefined, { stopBefore: MIGRATION });
  await pg.exec(`
    insert into organizations(id, name, type) values ('${ORG}', 'BeeSafe', 'program');
    insert into players(id, role) values ('${TEACHER}', 'teacher'), ('${STUDENT}', 'student'), ('${OTHER_TEACHER}', 'teacher');
    insert into players(id) values (gen_random_uuid()), (gen_random_uuid());
    insert into classes(id, organization_id, name) values ('${CLASS}', '${ORG}', 'Demo class');
    insert into class_members(class_id, player_id) values ('${CLASS}', '${TEACHER}'), ('${CLASS}', '${STUDENT}');`);
  for (const [position, id] of UNITS.entries()) {
    await pg.query(
      "insert into units(id, source, status, original_lang, position) values ($1, 'ready', 'approved', 'he', $2)",
      [id, position],
    );
    await pg.query(
      "insert into unit_translations(unit_id, lang, template_version, content, status) values ($1, 'he', $3, $2, 'approved')",
      [id, JSON.stringify(ready(id)), ready(id).templateVersion],
    );
    await pg.query('insert into assignments(class_id, unit_id, assigned_by) values ($1, $2, $3)', [
      CLASS,
      id,
      TEACHER,
    ]);
  }
}, 30000);
afterAll(async () => {
  await pg.close();
});

test('the migration runs on the live shape, and a second run is refused without changing anything', async () => {
  await pg.exec(await migrationSql(MIGRATION));
  expect((await pg.query('select owner_id, owner_role from classes')).rows).toEqual([
    { owner_id: TEACHER, owner_role: 'teacher' },
  ]);
  /* Not repeatable: it adds a column that is there. Supabase would record it once, and a second push does not run it */
  await expect(pg.exec(await migrationSql(MIGRATION))).rejects.toThrow();
  /* The failed run is one transaction, which a migration runner rolls back */
  await pg.exec('rollback');
  expect((await pg.query('select count(*)::int as n from classes')).rows).toEqual([{ n: 1 }]);
  /* The players that belong to no class are untouched */
  expect((await pg.query('select count(*)::int as n from players where role is null')).rows).toEqual([
    { n: 2 },
  ]);
}, 30000);

test('after it, the owner sees the class, its four units and its progress, and another teacher sees nothing', async () => {
  const repos = createPostgresSharedRepositories(pgliteDb(pg));
  const service = new ClassAssignmentsService(
    repos,
    testCatalog(repos, new PostgresUnitsV5Repository(pgliteDb(pg), () => undefined)),
  );
  const mine = await service.list(TEACHER);
  expect(mine.classes.map(({ name }) => name)).toEqual(['Demo class']);
  expect(mine.classes[0]?.assignments.map(({ unit }) => unit.id).sort()).toEqual([...UNITS].sort());
  expect((await service.progress(TEACHER, CLASS)).units.map(({ unitId }) => unitId).sort()).toEqual(
    [...UNITS].sort(),
  );
  expect((await service.list(OTHER_TEACHER)).classes).toEqual([]);
  await expect(service.progress(OTHER_TEACHER, CLASS)).rejects.toBeInstanceOf(NotFoundError);
  await expect(service.assign(OTHER_TEACHER, CLASS, 'bully')).rejects.toBeInstanceOf(NotFoundError);
}, 30000);
