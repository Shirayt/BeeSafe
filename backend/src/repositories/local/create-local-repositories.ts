import type { ReadyContent } from '../../content/ready-content.ts';
import type { Repositories, SharedRepositories } from '../repositories.ts';
import { localEducation } from './local-education.ts';
import { MemorySessionsRepository } from './memory-sessions.repository.ts';
import { LocalFeedRepository } from './local-feed.repository.ts';
import { LocalPlayersRepository } from './local-players.repository.ts';
import { LocalScoresRepository } from './local-scores.repository.ts';
import { LocalStageStateRepository } from './local-stage-state.repository.ts';
import { LocalUnitsRepository } from './local-units.repository.ts';
import { defaultOptions, type LocalOptions } from './options.ts';
import type { Store } from './store.ts';

/**
 * Every repository that does not depend on the version of the unit template, keeping its data in `store`. `readyUnitIds`
 * are the ready-made units a class can be assigned, and `feedPosts` the sample posts; neither is written to the store
 */
export function createLocalSharedRepositories(
  store: Store,
  readyUnitIds: ReadonlySet<string>,
  feedPosts: ReadyContent['feedPosts'],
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
  };
}

/**
 * Every repository, keeping its data in `store`: a MemoryStore (tests, DATA_STORE=memory) or a FileStore
 * (development). The ready-made units and the sample posts come from `content`, and are never written to the store.
 */
export function createLocalRepositories(
  store: Store,
  content: ReadyContent,
  options: Partial<LocalOptions> = {},
): Repositories {
  const all: LocalOptions = { ...defaultOptions, ...options };
  return {
    ...createLocalSharedRepositories(
      store,
      new Set(content.units.map(({ unit }) => unit.id)),
      content.feedPosts,
      options,
    ),
    units: new LocalUnitsRepository(store, content.units, all, content.unitTranslations),
  };
}
