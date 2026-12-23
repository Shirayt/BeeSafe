import type { FeedPost } from '@beesafe/shared';
import type { SharedRepositories } from '../repositories.ts';
import { localEducation } from './local-education.ts';
import { MemorySessionsRepository } from './memory-sessions.repository.ts';
import { LocalClassLessonsRepository } from './local-class-lessons.repository.ts';
import { LocalClassSnapshotsRepository } from './local-class-snapshots.repository.ts';
import { LocalFeedRepository } from './local-feed.repository.ts';
import { LocalPlayersRepository } from './local-players.repository.ts';
import { LocalScoresRepository } from './local-scores.repository.ts';
import { LocalStageStateRepository } from './local-stage-state.repository.ts';
import { defaultOptions, type LocalOptions } from './options.ts';
import type { Store } from './store.ts';

/**
 * Every repository that does not depend on the version of the unit template, keeping its data in `store`. `readyUnitIds`
 * are the ready-made units a class can be assigned, and `feedPosts` the sample posts; neither is written to the store
 */
export function createLocalSharedRepositories(
  store: Store,
  readyUnitIds: ReadonlySet<string>,
  feedPosts: FeedPost[],
  options: Partial<LocalOptions> = {},
): SharedRepositories {
  const all: LocalOptions = { ...defaultOptions, ...options };
  return {
    sessions: new MemorySessionsRepository(),
    ...localEducation(store, readyUnitIds, all),
    players: new LocalPlayersRepository(store, all),
    scores: new LocalScoresRepository(store, all),
    stageState: new LocalStageStateRepository(store, all),
    feed: new LocalFeedRepository(store, feedPosts, all),
    classSnapshots: new LocalClassSnapshotsRepository(store),
    classLessons: new LocalClassLessonsRepository(store, all),
  };
}
