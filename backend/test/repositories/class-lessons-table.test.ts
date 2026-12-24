// The checks of the class_lessons table itself. The repository refuses the same values before they reach it, so its
// contract cannot show that the migration has them.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { PostgresClassLessonsRepository } from '../../src/repositories/postgres/postgres-class-lessons.repository.ts';
import { migratedDatabase, pgliteDb } from '../fixtures/pglite.ts';
import { PLAYER_1 } from './contracts/setup.ts';

const CLASS = '0b1f6a1e-5c3d-4e2a-9f10-6a7b8c9d0ec1';
const pg = await migratedDatabase();
const db = pgliteDb(pg);

const VALID = {
  class_id: CLASS,
  unit_id: 'stranger',
  lang: 'he',
  base_lesson_id: 'stranger-base-13-15',
  base_lesson_version: 1,
  duration: 10,
  age_group: '13-15',
  source: 'base',
  generated: '[]',
};
const insert = (over: Record<string, unknown> = {}) => {
  const row = { ...VALID, ...over };
  const columns = Object.keys(row);
  return db.query<{ id: string }>(
    `insert into class_lessons (${columns.join(', ')})
     values (${columns.map((_, i) => `$${String(i + 1)}`).join(', ')}) returning id::text as id`,
    Object.values(row),
  );
};

beforeAll(async () => {
  await db.query(
    `insert into players (id, auth_user_id, display_name, role, is_active) values ($1, $1, 'Teacher', 'teacher', true)`,
    [PLAYER_1],
  );
  await db.query(
    "insert into units (id, source, original_lang, position) values ('stranger', 'ready', 'he', 0)",
  );
  await db.query(
    `with org as (insert into organizations (name, type) values ('School', 'school') returning id)
     insert into classes (id, organization_id, name, owner_id) select $1, id, 'A', $2 from org`,
    [CLASS, PLAYER_1],
  );
});
afterAll(() => pg.close());

test.each<[string, Record<string, unknown>]>([
  ['another language', { lang: 'en' }],
  ['version 0 of the base lesson', { base_lesson_version: 0 }],
  ['another duration', { duration: 12 }],
  ['another age group', { age_group: '7-9' }],
  ['stage 5', { focus_stage: 5 }],
  ['another source', { source: 'other' }],
  ['an adapted text with no model', { source: 'adapted', prompt_version: 1 }],
  ['an adapted text with no prompt version', { source: 'adapted', model: 'm' }],
  ['a base text with a model', { model: 'm' }],
  ['a base text with a prompt version', { prompt_version: 1 }],
  ['sections that are not a list', { generated: '{}' }],
  ['edited texts that are not an object', { edited_texts: '[]' }],
  ['revision 0', { revision: 0 }],
])('the class lessons table refuses %s', async (_name, over) => {
  await expect(insert(over)).rejects.toMatchObject({ code: '23514' });
});

test('the class lessons repository never gives a row whose JSON is not a lesson', async () => {
  const [row] = await insert({ generated: '[{"id":"opening-1"}]' });
  if (!row) throw new Error('Expected a row');
  await expect(new PostgresClassLessonsRepository(db).find(CLASS, row.id)).rejects.toThrow();
});

test('a lesson saved before the fixed texts is read with none', async () => {
  const old = {
    id: 'opening-1',
    type: 'opening',
    title: 'פתיח',
    audience: 'class',
    locked: false,
    minutes: 2,
    text: 'טקסט',
  };
  const [row] = await insert({ generated: JSON.stringify([old]) });
  if (!row) throw new Error('Expected a row');
  const lesson = await new PostgresClassLessonsRepository(db).find(CLASS, row.id);
  expect(lesson?.generated).toEqual([{ ...old, fixedText: null }]);
});

test('class lessons go with their class, and keep their unit', async () => {
  await insert();
  await expect(db.query("delete from units where id = 'stranger'")).rejects.toMatchObject({ code: '23001' });
  await db.query('delete from classes where id = $1', [CLASS]);
  expect(await db.query('select id from class_lessons')).toEqual([]);
});
