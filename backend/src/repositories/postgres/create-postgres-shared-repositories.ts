import type { SharedRepositories } from '../repositories.ts';
import type { Db } from './db.ts';
import { postgresEducation } from './postgres-education.ts';
import { postgresSessions } from './postgres-sessions.repository.ts';
import { PostgresClassLessonsRepository } from './postgres-class-lessons.repository.ts';
import { PostgresClassSnapshotsRepository } from './postgres-class-snapshots.repository.ts';
import { PostgresFeedRepository } from './postgres-feed.repository.ts';
import { PostgresPlayersRepository } from './postgres-players.repository.ts';
import { PostgresScoresRepository } from './postgres-scores.repository.ts';
import { PostgresStageStateRepository } from './postgres-stage-state.repository.ts';

export function createPostgresSharedRepositories(db: Db): SharedRepositories {
  return {
    sessions: postgresSessions(db),
    ...postgresEducation(db),
    players: new PostgresPlayersRepository(db),
    scores: new PostgresScoresRepository(db),
    stageState: new PostgresStageStateRepository(db),
    feed: new PostgresFeedRepository(db),
    classSnapshots: new PostgresClassSnapshotsRepository(db),
    classLessons: new PostgresClassLessonsRepository(db),
  };
}
