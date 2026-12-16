/**
 * The one thing the Postgres repositories need from a database: run a query with parameters and get its rows.
 * The server gives them Supabase through the `postgres` client (postgresDb); the tests give them PGlite, Postgres
 * in memory, with the same migrations. So the SQL is written once and checked on a real Postgres.
 *
 * The queries turn what could differ between the two clients into plain JSON values in SQL: dates are written
 * with iso() and days as text, so a row reads the same from both.
 */
import postgres from 'postgres';

export interface Db {
  query<Row extends object>(text: string, params?: readonly unknown[]): Promise<Row[]>;
}

/** Supabase, or any Postgres, at `url`. `prepare: false` lets it run through Supabase's pooler too */
export function postgresDb(url: string): Db & { close: () => Promise<void> } {
  const sql = postgres(url, { prepare: false, onnotice: () => undefined });
  return {
    async query<Row extends object>(text: string, params: readonly unknown[] = []) {
      return (await sql.unsafe(text, params as postgres.ParameterOrJSON<never>[])) as unknown as Row[];
    },
    close: () => sql.end({ timeout: 5 }),
  };
}

/** A timestamptz column as ISO 8601 in UTC with milliseconds (2026-12-16T08:00:00.000Z), as the types have it */
export const iso = (column: string): string =>
  `to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A player's ID is a uuid column, so an ID that is not a UUID is a player that does not exist */
export const isUuid = (id: string): boolean => UUID.test(id);

/** A value for a jsonb parameter ($1::jsonb): sent as its JSON text, so a string or a number stays JSON */
export const json = (value: unknown): string => JSON.stringify(value);
