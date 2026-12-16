// The Postgres repositories, on PGlite with the tables of supabase/migrations/: every contract, plus what only
// these implementations do.
import { describe, expect, test, vi } from 'vitest';
import { createPostgresRepositories } from '../../src/repositories/postgres/create-postgres-repositories.ts';
import { syncReadyContent } from '../../src/repositories/postgres/sync-ready-content.ts';
import { content, newUnit } from '../fixtures/content.ts';
import { emptyTables, migratedDatabase, pgliteDb } from '../fixtures/pglite.ts';
import { feedRepositoryContract } from './contracts/feed.contract.ts';
import { playersRepositoryContract } from './contracts/players.contract.ts';
import { scoresRepositoryContract } from './contracts/scores.contract.ts';
import { PLAYER_1, PLAYER_2, type SetUp } from './contracts/setup.ts';
import { stageStateRepositoryContract } from './contracts/stage-state.contract.ts';
import { unitsRepositoryContract } from './contracts/units.contract.ts';

const pg = await migratedDatabase();
const db = pgliteDb(pg);

const setUp: SetUp = async () => {
  await emptyTables(pg);
  await syncReadyContent(db, content);
  await db.query('insert into players (id) values ($1), ($2)', [PLAYER_1, PLAYER_2]);
  return createPostgresRepositories(db);
};

describe('the Postgres repositories', () => {
  unitsRepositoryContract(setUp);
  playersRepositoryContract(setUp);
  scoresRepositoryContract(setUp);
  stageStateRepositoryContract(setUp);
  feedRepositoryContract(setUp);
});

test('syncing the ready-made content again changes nothing, and keeps the progress saved in it', async () => {
  const { scores, units } = await setUp();
  const unitId = content.units[0]?.unit.id ?? '';
  const score = await scores.saveBest({ playerId: PLAYER_1, unitId, stage: 1, bestXp: 30 });
  await syncReadyContent(db, content);
  expect(await units.listForPlayer(PLAYER_1)).toEqual(content.units);
  expect(await scores.listByPlayer(PLAYER_1)).toEqual([score]);
});

test('a ready-made unit is kept in the language it is written in, as approved content', async () => {
  await setUp();
  const rows = await db.query<{ id: string; source: string; status: string; langs: string[] }>(
    `select u.id, u.source, u.status, array_agg(t.lang || ':' || t.status) as langs
     from units u join unit_translations t on t.unit_id = u.id group by u.id order by u.position`,
  );
  expect(rows).toEqual(
    content.units.map(({ unit }) => ({
      id: unit.id,
      source: 'ready',
      status: 'approved',
      langs: [`${unit.lang}:approved`],
    })),
  );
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
  const rows = await db.query<{ relname: string; relrowsecurity: boolean }>(
    `select relname, relrowsecurity from pg_class
     where relnamespace = 'public'::regnamespace and relkind = 'r' order by relname`,
  );
  expect(rows.length).toBe(7);
  expect(rows.filter((row) => !row.relrowsecurity)).toEqual([]);
});
