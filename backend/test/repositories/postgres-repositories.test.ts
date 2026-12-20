import { assignableFromRepository } from '../../legacy/services/assignable-units.ts';
// The Postgres repositories, on PGlite with the tables of supabase/migrations/: every contract, plus what only
// these implementations do.
import { describe, expect, test, vi } from 'vitest';
import { createPostgresRepositories } from '../../legacy/repositories/postgres/create-postgres-repositories.ts';
import { syncReadyContent } from '../../legacy/repositories/postgres/sync-ready-content.ts';
import { ClassAssignmentsService } from '../../src/services/class-assignments.service.ts';
import { loadReadyContent } from '../../legacy/content/ready-content.ts';
import { content, newUnit } from '../fixtures/content.ts';
import { emptyTables, migratedDatabase, pgliteDb } from '../fixtures/pglite.ts';
import { educationContract } from './contracts/education.contract.ts';
import { feedRepositoryContract } from './contracts/feed.contract.ts';
import { playersRepositoryContract } from './contracts/players.contract.ts';
import { scoresRepositoryContract } from './contracts/scores.contract.ts';
import { sessionsContract } from './contracts/sessions.contract.ts';
import { PLAYER_1, PLAYER_2, type SetUp } from './contracts/setup.ts';
import { stageStateRepositoryContract } from './contracts/stage-state.contract.ts';
import { unitsRepositoryContract } from './contracts/units.contract.ts';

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
  await syncReadyContent(db, content);
  await db.query('insert into players (id) values ($1), ($2)', [PLAYER_1, PLAYER_2]);
  return createPostgresRepositories(db);
};

describe('the Postgres repositories', () => {
  sessionsContract(setUp);
  educationContract(setUp);
  unitsRepositoryContract(setUp);
  playersRepositoryContract(setUp);
  scoresRepositoryContract(setUp);
  stageStateRepositoryContract(setUp);
  feedRepositoryContract(setUp);
});

test('class progress takes the same number of queries for one student and for a full class', async () => {
  const setup = await setUp();
  let queries = 0;
  const counted = createPostgresRepositories({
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
  const service = new ClassAssignmentsService(counted, assignableFromRepository(counted.units));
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

test('syncing the ready-made content again changes nothing, and keeps the progress saved in it', async () => {
  const { scores, units } = await setUp();
  const unitId = content.units[0]?.unit.id ?? '';
  const score = await scores.saveBest({ playerId: PLAYER_1, unitId, stage: 1, bestXp: 30 });
  await syncReadyContent(db, content);
  expect(await units.listForPlayer(PLAYER_1)).toEqual(content.units);
  expect(await scores.listByPlayer(PLAYER_1)).toEqual([score]);
});

test('a unit the production content withholds stays in the database, but cannot be listed or opened, and its progress is kept', async () => {
  const { scores, units } = await setUp();
  const production = await loadReadyContent(undefined, undefined, { hideDevUnits: true });
  const hidden = 'missing-package';
  expect(content.units.some(({ unit }) => unit.id === hidden)).toBe(true);
  expect(production.withheldUnitIds).toEqual([hidden]);
  const score = await scores.saveBest({ playerId: PLAYER_1, unitId: hidden, stage: 1, bestXp: 40 });
  await syncReadyContent(db, production);
  const ids = async (lang?: string) => (await units.listForPlayer(PLAYER_1, lang)).map(({ unit }) => unit.id);
  for (const lang of [undefined, 'he', 'ar']) {
    expect(await ids(lang)).not.toContain(hidden);
    expect(await units.findById(hidden, lang)).toBeNull();
  }
  expect(await ids()).toEqual(production.units.map(({ unit }) => unit.id));
  /* Nothing was deleted: the rows, the translations and the progress are all still there */
  expect(await db.query(`select source, status from units where id = $1`, [hidden])).toEqual([
    { source: 'ready', status: 'draft' },
  ]);
  expect(
    (await db.query(`select lang from unit_translations where unit_id = $1 order by lang`, [hidden])).length,
  ).toBeGreaterThan(0);
  expect(await scores.listByPlayer(PLAYER_1)).toEqual([score]);
  /* Syncing the production content again changes nothing */
  await syncReadyContent(db, production);
  expect(await units.findById(hidden)).toBeNull();
  /* Shown again (development, or the unit finished): it is back, with its progress */
  await syncReadyContent(db, content);
  expect((await units.findById(hidden))?.unit.id).toBe(hidden);
  expect(await ids()).toContain(hidden);
  const prod = createPostgresRepositories(db, undefined, production.withheldUnitIds).units;
  for (const lang of [undefined, 'he', 'ar']) {
    expect(await prod.findById(hidden, lang)).toBeNull();
    expect((await prod.listForPlayer(PLAYER_1, lang)).map(({ unit }) => unit.id)).not.toContain(hidden);
  }
  expect(await scores.listByPlayer(PLAYER_1)).toEqual([score]);
});

test('a ready-made unit is kept in the language it is written in, with its translations, as approved content', async () => {
  await setUp();
  const rows = await db.query<{
    id: string;
    source: string;
    status: string;
    original_lang: string;
    langs: string[];
  }>(
    `select u.id, u.source, u.status, u.original_lang,
            array_agg(t.lang || ':' || t.status order by t.lang <> u.original_lang, t.lang) as langs
     from units u join unit_translations t on t.unit_id = u.id group by u.id order by u.position`,
  );
  expect(rows).toEqual(
    content.units.map(({ unit }) => ({
      id: unit.id,
      source: 'ready',
      status: 'approved',
      original_lang: unit.lang,
      langs: [
        `${unit.lang}:approved`,
        ...content.unitTranslations
          .filter((translation) => translation.unit.id === unit.id)
          .map((translation) => `${translation.unit.lang}:approved`)
          .sort(),
      ],
    })),
  );
});

test('a translation that is not approved is not shown: the unit comes in its own language', async () => {
  const { units } = await setUp();
  const [first] = content.units;
  await db.query(`update unit_translations set status = 'draft' where unit_id = $1 and lang = 'ar'`, [
    first?.unit.id,
  ]);
  expect(await units.findById(first?.unit.id ?? '', 'ar')).toEqual(first);
});

test('a teacher-created unit is never localized from a translation row', async () => {
  const { units } = await setUp();
  const created = await units.create({ unit: newUnit('שלי'), createdBy: PLAYER_1 });
  const translated = { ...newUnit('Arabic'), id: created.unit.id, lang: 'ar' };
  await db.query(
    `insert into unit_translations(unit_id,lang,template_version,content,status)
     values ($1,'ar',$2,$3::text::jsonb,'approved')`,
    [created.unit.id, translated.templateVersion, JSON.stringify(translated)],
  );
  expect(await units.findById(created.unit.id, 'ar')).toEqual(created);
});

test('syncing again brings a changed translation up to date, and keeps the unit’s own language', async () => {
  const { units } = await setUp();
  const [first] = content.unitTranslations;
  if (!first) throw new Error('backend/content has no translation');
  await db.query(
    `update unit_translations set content = content || '{"title":"old"}' where unit_id = $1 and lang = $2`,
    [first.unit.id, first.unit.lang],
  );
  await syncReadyContent(db, content);
  expect(await units.findById(first.unit.id, first.unit.lang)).toEqual(first);
  const [row] = await db.query<{ original_lang: string }>('select original_lang from units where id = $1', [
    first.unit.id,
  ]);
  expect(row?.original_lang).toBe(content.units.find(({ unit }) => unit.id === first.unit.id)?.unit.lang);
});

test('a saved unit that no longer fits the template is left out, and reported once', async () => {
  await setUp();
  const warn = vi.fn<(message: string) => void>();
  const { units } = createPostgresRepositories(db, warn);
  await db.query(
    `insert into units (id, source, original_lang, created_by) values ('broken', 'teacher', 'he', $1)`,
    [PLAYER_1],
  );
  await db.query(
    `insert into unit_translations (unit_id, lang, template_version, content)
     values ('broken', 'he', 4, '{"title": "שבורה"}')`,
  );
  expect(await units.listForPlayer(PLAYER_1)).toEqual(content.units);
  expect(await units.findById('broken')).toBeNull();
  expect(warn).toHaveBeenCalledOnce();
  expect(warn.mock.calls[0]?.[0]).toContain('"broken"');
});

test('a unit a player saves is a draft by a teacher, in its own language', async () => {
  const { units } = await setUp();
  const created = await units.create({ unit: newUnit(), createdBy: PLAYER_1 });
  const [row] = await db.query<{ source: string; status: string; original_lang: string; lang: string }>(
    `select u.source, u.status, u.original_lang, t.lang
     from units u join unit_translations t on t.unit_id = u.id where u.id = $1`,
    [created.unit.id],
  );
  expect(row).toEqual({ source: 'teacher', status: 'draft', original_lang: 'he', lang: 'he' });
});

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
    'class_members',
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
