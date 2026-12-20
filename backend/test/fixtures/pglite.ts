// Postgres in memory (PGlite), with the tables of supabase/migrations/, for the Postgres repositories' tests.
import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import type { Db, TransactionalDb } from '../../src/repositories/postgres/db.ts';

const MIGRATIONS = new URL('../../../supabase/migrations/', import.meta.url);
const INITIAL_MIGRATION = '20261216203410_initial_tables.sql';

// These migrations run against Supabase's managed storage schema, which PGlite does not provide.
const SUPABASE_STORAGE_MIGRATIONS: ReadonlySet<string> = new Set([
  '20261214212554_create_phone_images_bucket.sql',
  '20261214225752_temp_allow_upload_phone_images.sql',
  '20261214225914_drop_temp_upload_phone_images.sql',
]);

export const migrationSql = (name: string): Promise<string> => readFile(new URL(name, MIGRATIONS), 'utf8');

/**
 * A new database with every migration run, in the order of their names (the date they start with). With
 * `stopBefore`, only the ones before the migration of that name, to test it on data that is already there
 */
export async function migratedDatabase(
  afterInitial?: (pg: PGlite) => Promise<void>,
  { stopBefore }: { stopBefore?: string } = {},
): Promise<PGlite> {
  const migrations = (await readdir(MIGRATIONS))
    .filter((name) => name.endsWith('.sql') && !SUPABASE_STORAGE_MIGRATIONS.has(name))
    .sort();
  if (!migrations.includes(INITIAL_MIGRATION)) {
    throw new Error(`Missing initial PGlite migration: ${INITIAL_MIGRATION}`);
  }
  const [firstMigration] = migrations;
  if (firstMigration !== undefined && firstMigration !== INITIAL_MIGRATION) {
    throw new Error(`Unexpected migration before the initial PGlite schema: ${firstMigration}`);
  }
  if (stopBefore !== undefined && !migrations.includes(stopBefore)) {
    throw new Error(`Unknown PGlite migration stop point: ${stopBefore}`);
  }

  const pg = new PGlite();
  try {
    for (const name of migrations) {
      if (name === stopBefore) break;
      await pg.exec(await migrationSql(name));
      if (name === INITIAL_MIGRATION) await afterInitial?.(pg);
    }
    return pg;
  } catch (error) {
    await pg.close();
    throw error;
  }
}

/** PGlite as the repositories' Db */
export const pgliteDb = (pg: PGlite): Db => ({
  async query<Row extends object>(text: string, params: readonly unknown[] = []) {
    return (await pg.query<Row>(text, [...params])).rows;
  },
});

/** PGlite as a database for transactions: `run` gets the transaction as a Db, and a throw rolls it back */
export const pgliteTransactionalDb = (pg: PGlite): TransactionalDb => ({
  transaction: <T>(run: (tx: Db) => Promise<T>): Promise<T> =>
    pg.transaction(async (tx) =>
      run({
        async query<Row extends object>(text: string, params: readonly unknown[] = []) {
          return (await tx.query<Row>(text, [...params])).rows;
        },
      }),
    ),
});

/** Empties every table, so a test starts from nothing, without making the database again */
export async function emptyTables(pg: PGlite): Promise<void> {
  await pg.exec(
    'truncate organizations, players, units, unit_translations, stage_scores, stage_state, feed_posts, feed_reactions cascade',
  );
}
