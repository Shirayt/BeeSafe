// Postgres in memory (PGlite), with the tables of supabase/migrations/, for the Postgres repositories' tests.
import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import type { Db } from '../../src/repositories/postgres/db.ts';

const MIGRATIONS = new URL('../../../supabase/migrations/', import.meta.url);

/** A new database with every migration run, in the order of their names (the date they start with) */
export async function migratedDatabase(afterInitial?: (pg: PGlite) => Promise<void>): Promise<PGlite> {
  const pg = new PGlite();
  for (const name of (await readdir(MIGRATIONS)).filter((file) => file.endsWith('.sql')).sort()) {
    await pg.exec(await readFile(new URL(name, MIGRATIONS), 'utf8'));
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
