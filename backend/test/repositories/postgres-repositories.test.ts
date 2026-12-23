import { testCatalog } from '../fixtures/services.ts';
import { PostgresUnitsV5Repository } from '../../src/repositories/postgres/postgres-units-v5.repository.ts';
import { seedContent } from '../fixtures/seed-content.ts';
import { content } from '../fixtures/content.ts';
// The Postgres repositories, on PGlite with the tables of supabase/migrations/: every contract, plus what only
// these implementations do.
import { describe, expect, test } from 'vitest';
import { createPostgresSharedRepositories } from '../../src/repositories/postgres/create-postgres-shared-repositories.ts';
import { ClassAssignmentsService } from '../../src/services/class-assignments.service.ts';
import { emptyTables, migratedDatabase, pgliteDb } from '../fixtures/pglite.ts';
import { classLessonsRepositoryContract } from './contracts/class-lessons.contract.ts';
import { classSnapshotsRepositoryContract } from './contracts/class-snapshots.contract.ts';
import { educationContract } from './contracts/education.contract.ts';
import { feedRepositoryContract } from './contracts/feed.contract.ts';
import { playersRepositoryContract } from './contracts/players.contract.ts';
import { scoresRepositoryContract } from './contracts/scores.contract.ts';
import { sessionsContract } from './contracts/sessions.contract.ts';
import { PLAYER_1, PLAYER_2, type SetUp } from './contracts/setup.ts';
import { stageStateRepositoryContract } from './contracts/stage-state.contract.ts';

const pg = await migratedDatabase();
const db = pgliteDb(pg);

test('the account migration preserves existing progress and requires explicit activation', async () => {
  const upgraded = await migratedDatabase(async (initial) => {
    await initial.query('insert into players(id) values ($1)', [PLAYER_1]);
    await initial.exec("insert into units(id,source,original_lang,position) values ('old','ready','he',0)");
    await initial.query("insert into stage_scores(player_id,unit_id,stage,best_xp) values ($1,'old',1,75)", [
      PLAYER_1,
    ]);
  });
  try {
    expect(
      (
        await upgraded.query(
          'select p.id,p.is_active,s.best_xp from players p join stage_scores s on s.player_id=p.id',
        )
      ).rows,
    ).toEqual([{ id: PLAYER_1, is_active: false, best_xp: 75 }]);
    await expect(upgraded.exec('update players set is_active=true')).rejects.toMatchObject({ code: '23514' });
  } finally {
    await upgraded.close();
  }
}, 15000);

const setUp: SetUp = async () => {
  await emptyTables(pg);
  await seedContent(db, content);
  await db.query('insert into players (id) values ($1), ($2)', [PLAYER_1, PLAYER_2]);
  return createPostgresSharedRepositories(db);
};

describe('the Postgres repositories', () => {
  sessionsContract(setUp);
  educationContract(setUp);
  playersRepositoryContract(setUp);
  scoresRepositoryContract(setUp);
  stageStateRepositoryContract(setUp);
  feedRepositoryContract(setUp);
  classSnapshotsRepositoryContract(setUp);
  classLessonsRepositoryContract(setUp);
});

test('class progress takes the same number of queries for one student and for a full class', async () => {
  const setup = await setUp();
  let queries = 0;
  const counted = createPostgresSharedRepositories({
    query: (text, params) => {
      queries += 1;
      return db.query(text, params);
    },
  });
  const { organizations, classes, memberships, assignments, players, accounts, scores } = setup;
  await db.query("update players set role = 'teacher' where id = $1", [PLAYER_1]);
  const org = await organizations.create({ name: 'School', type: 'school' });
  const classroom = await classes.create({
    organizationId: org.id,
    name: 'A',
    academicYear: null,
    ownerId: PLAYER_1,
  });
  await assignments.createMany({
    unitId: 'stranger',
    classIds: [classroom.id],
    assignedBy: PLAYER_1,
    dueAt: null,
  });
  const join = async (playerId: string) => {
    await players.findOrCreate(playerId);
    await accounts.save({
      playerId,
      authUserId: playerId,
      displayName: 'Student',
      role: 'student',
      isActive: true,
      addressForm: null,
    });
    await memberships.join(classroom.id, playerId);
    await scores.saveBest({ playerId, unitId: 'stranger', stage: 1, bestXp: 10 });
  };
  const service = new ClassAssignmentsService(
    counted,
    testCatalog(counted, new PostgresUnitsV5Repository(db, () => undefined)),
  );
  const measure = async () => {
    queries = 0;
    const result = await service.progress(PLAYER_1, classroom.id);
    return { queries, students: result.units[0]?.students.length };
  };

  await join(PLAYER_2);
  const one = await measure();
  for (let n = 10; n < 40; n += 1) await join(`a02da1ba-09fd-4da3-99e1-f84cd2de00${String(n)}`);
  const many = await measure();

  expect([one.students, many.students]).toEqual([1, 31]);
  expect(many.queries).toBe(one.queries);
}, 30_000);

test('the browser’s keys can read nothing: every table has Row Level Security on', async () => {
  expect(
    await db.query(
      `select relname, relrowsecurity from pg_class
       where relnamespace = 'private'::regnamespace and relkind = 'r' order by relname`,
    ),
  ).toEqual([
    { relname: 'app_sessions', relrowsecurity: true },
    { relname: 'login_identities', relrowsecurity: true },
  ]);
  const rows = await db.query<{ relname: string; relrowsecurity: boolean }>(
    `select relname, relrowsecurity from pg_class
     where relnamespace = 'public'::regnamespace and relkind = 'r' order by relname`,
  );
  expect(rows.map((row) => row.relname)).toEqual([
    'assignments',
    'class_lessons',
    'class_members',
    'class_weekly_snapshots',
    'classes',
    'feed_posts',
    'feed_reactions',
    'organizations',
    'players',
    'stage_scores',
    'stage_state',
    'unit_translations',
    'units',
  ]);
  expect(rows.filter((row) => !row.relrowsecurity)).toEqual([]);
});

test('history restricts parent deletes, including ended memberships and archived assignments', async () => {
  const { organizations, classes, memberships, assignments } = await setUp();
  await db.query("update players set role = 'teacher' where id = $1", [PLAYER_2]);
  const org = await organizations.create({ name: 'School', type: 'school' });
  const make = (name: string) =>
    classes.create({ organizationId: org.id, name, academicYear: null, ownerId: PLAYER_2 });
  const roster = await make('Roster');
  const lesson = await make('Lesson');
  await memberships.join(roster.id, PLAYER_1);
  await expect(
    db.query("update class_members set left_at=joined_at-interval '1 second'"),
  ).rejects.toMatchObject({ code: '23514' });
  await memberships.leave(roster.id, PLAYER_1);
  const [assignment] = await assignments.createMany({
    unitId: 'stranger',
    classIds: [lesson.id],
    assignedBy: PLAYER_2,
    dueAt: null,
  });
  if (!assignment) throw new Error('Expected assignment');
  await assignments.archive(assignment.id);
  await classes.archive(roster.id);
  await classes.archive(lesson.id);
  for (const [table, id] of [
    ['organizations', org.id],
    ['classes', roster.id],
    ['classes', lesson.id],
    ['players', PLAYER_1],
    ['players', PLAYER_2],
    ['units', 'stranger'],
  ] as const) {
    await expect(db.query(`delete from ${table} where id=$1`, [id])).rejects.toMatchObject({ code: '23001' });
  }
});

test('the owner of a class cannot be deleted, even with no membership or assignment', async () => {
  const { organizations, classes } = await setUp();
  await db.query("update players set role = 'teacher' where id = $1", [PLAYER_1]);
  const org = await organizations.create({ name: 'School', type: 'school' });
  await classes.create({ organizationId: org.id, name: 'A', academicYear: null, ownerId: PLAYER_1 });
  await expect(db.query('delete from players where id = $1', [PLAYER_1])).rejects.toMatchObject({
    code: '23001',
    constraint: 'classes_owner_fkey',
  });
});

test('the database rejects a short digest even on direct inserts', async () => {
  await setUp();
  await expect(
    db.query(
      "insert into private.login_identities(player_id,identifier_digest,auth_alias,key_version) values ($1,decode('ab','hex'),'example',1)",
      [PLAYER_1],
    ),
  ).rejects.toMatchObject({ code: '23514' });
});
