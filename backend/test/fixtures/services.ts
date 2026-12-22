import type { SharedRepositories } from '../../src/repositories/repositories.ts';
import type { UnitsV5Repository } from '../../src/repositories/units-v5.repository.ts';
import { MemoryStore } from '../../src/repositories/local/memory-store.ts';
import { createLocalSharedRepositories } from '../../src/repositories/local/create-local-shared-repositories.ts';
import { LocalUnitsV5Repository } from '../../src/repositories/local/local-units-v5.repository.ts';
import { FeedService } from '../../src/services/feed.service.ts';
import { PlayersService } from '../../src/services/players.service.ts';
import { ProgressService } from '../../src/services/progress.service.ts';
import { UnitsV5Catalog } from '../../src/services/units-v5-catalog.service.ts';
import { UnitsV5Service } from '../../src/services/units-v5.service.ts';
import { content } from './content.ts';

export const ME = '7b0c5c3e-2f2a-4d5e-9a51-3c1f1e2a9b10';
export const OTHER = 'c4a1f0d2-8e3b-4c6a-9f7e-2b5d8a1c3e40';
export const NOW = new Date('2026-12-14T10:00:00.000Z');

export function testCatalog(repositories: SharedRepositories, units: UnitsV5Repository) {
  return new UnitsV5Catalog({
    ready: content,
    assignments: repositories.assignments,
    units: new UnitsV5Service(units, {
      isAssigned: async (playerId, unitId) =>
        (await repositories.assignments.listActiveByStudent(playerId)).some(
          (assignment) => assignment.unitId === unitId,
        ),
    }),
  });
}

export async function setUpServices(now: () => Date = () => NOW) {
  const store = new MemoryStore();
  const ids = new Set(content.units.map(({ id }) => id));
  const repositories = createLocalSharedRepositories(store, ids, content.feedPosts, { now });
  await repositories.players.findOrCreate(ME);
  await repositories.players.findOrCreate(OTHER);
  const units = testCatalog(repositories, new LocalUnitsV5Repository({ now }, store));
  return {
    repositories,
    units,
    players: new PlayersService({ players: repositories.players, units, now }),
    progress: new ProgressService({ ...repositories, units }),
    feed: new FeedService({ ...repositories, units, postTranslations: content.postTranslations }),
  };
}
