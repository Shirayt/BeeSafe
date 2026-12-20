import type { Repositories } from '../repositories.ts';
import type { Db } from './db.ts';
import { postgresEducation } from './postgres-education.ts';
import { postgresSessions } from './postgres-sessions.repository.ts';
import { PostgresFeedRepository } from './postgres-feed.repository.ts';
import { PostgresPlayersRepository } from './postgres-players.repository.ts';
import { PostgresScoresRepository } from './postgres-scores.repository.ts';
import { PostgresStageStateRepository } from './postgres-stage-state.repository.ts';
import { PostgresUnitsRepository } from './postgres-units.repository.ts';

/**
 * Every repository, keeping its data in Postgres: Supabase (DATA_STORE=supabase), or PGlite in the tests. The
 * tables are made by supabase/migrations/, and the ready-made content is written into them by syncReadyContent.
 * The database gives the IDs and the times.
 */
export function createPostgresRepositories(
  db: Db,
  warn: (message: string) => void = (message) => {
    console.warn(message);
  },
  withheld: readonly string[] = [],
): Repositories {
  return {
    sessions: postgresSessions(db),
    ...postgresEducation(db),
    units: new PostgresUnitsRepository(db, warn, withheld),
    players: new PostgresPlayersRepository(db),
    scores: new PostgresScoresRepository(db),
    stageState: new PostgresStageStateRepository(db),
    feed: new PostgresFeedRepository(db),
  };
}
