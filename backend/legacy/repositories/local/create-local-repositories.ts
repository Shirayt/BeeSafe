import type { ReadyContent } from '../../content/ready-content.ts';
import type { LegacyRepositories } from '../units.repository.ts';
import { LocalUnitsRepository } from './local-units.repository.ts';
import { defaultOptions, type LocalOptions } from '../../../src/repositories/local/options.ts';
import type { Store } from '../../../src/repositories/local/store.ts';
import { createLocalSharedRepositories } from '../../../src/repositories/local/create-local-shared-repositories.ts';

/**
 * Every repository, keeping its data in `store`: a MemoryStore (tests, DATA_STORE=memory) or a FileStore
 * (development). The ready-made units and the sample posts come from `content`, and are never written to the store.
 */
export function createLocalRepositories(
  store: Store,
  content: ReadyContent,
  options: Partial<LocalOptions> = {},
): LegacyRepositories {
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
