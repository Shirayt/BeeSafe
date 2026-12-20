import type { LegacyRepositories } from '../units.repository.ts';
import type { Db } from '../../../src/repositories/postgres/db.ts';
import { PostgresUnitsRepository } from './postgres-units.repository.ts';
import { createPostgresSharedRepositories } from '../../../src/repositories/postgres/create-postgres-shared-repositories.ts';

export function createPostgresRepositories(
  db: Db,
  warn: (message: string) => void = (message) => {
    console.warn(message);
  },
  withheld: readonly string[] = [],
): LegacyRepositories {
  return { ...createPostgresSharedRepositories(db), units: new PostgresUnitsRepository(db, warn, withheld) };
}
