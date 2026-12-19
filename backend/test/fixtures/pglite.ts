// Postgres in memory (PGlite), with the tables of supabase/migrations/, for the Postgres repositories' tests.
import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import type { Db } from '../../src/repositories/postgres/db.ts';

const MIGRATIONS = new URL('../../../supabase/migrations/', import.meta.url);

export const migrationSql = (name: string): Promise<string> => readFile(new URL(name, MIGRATIONS), 'utf8');

/**
 * A new database with every migration run, in the order of their names (the date they start with). With
 * `stopBefore`, only the ones before the migration of that name, to test it on data that is already there
 */
export async function migratedDatabase(
  afterInitial?: (pg: PGlite) => Promise<void>,
  { stopBefore }: { stopBefore?: string } = {},
): Promise<PGlite> {
  const pg = new PGlite();
  for (const name of (await readdir(MIGRATIONS)).filter((file) => file.endsWith('.sql')).sort()) {
    if (name === stopBefore) break;
    await pg.exec(await migrationSql(name));
    if (name === '20261216120000_initial_tables.sql') await afterInitial?.(pg);
  }
  return pg;
}

/** PGlite as the repositories' Db */
export const pgliteDb = (pg: PGlite): Db => ({
  async query<Row extends object>(text: string, params: readonly unknown[] = []) {
    return (await pg.query<Row>(text, [...params])).rows;
  },
});

/** Empties every table, so a test starts from nothing, without making the database again */
export async function emptyTables(pg: PGlite): Promise<void> {
  await pg.exec(
    'truncate organizations, players, units, unit_translations, stage_scores, stage_state, feed_posts, feed_reactions cascade',
  );
}
