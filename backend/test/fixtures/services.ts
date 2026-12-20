// The services as the container builds them, on a memory store and a clock the test sets.
import { createLocalRepositories } from '../../legacy/repositories/local/create-local-repositories.ts';
import { MemoryStore } from '../../src/repositories/local/memory-store.ts';
import { FeedService } from '../../src/services/feed.service.ts';
import { PlayersService } from '../../src/services/players.service.ts';
import { ProgressService } from '../../src/services/progress.service.ts';
import { UnitsService } from '../../legacy/services/units.service.ts';
import { content } from './content.ts';

/** Two players, as the client makes their IDs */
export const ME = '7b0c5c3e-2f2a-4d5e-9a51-3c1f1e2a9b10';
export const OTHER = 'c4a1f0d2-8e3b-4c6a-9f7e-2b5d8a1c3e40';

/** The time the tests run at, unless they set another: 10:00 UTC on 2026-12-14 */
export const NOW = new Date('2026-12-14T10:00:00.000Z');

export async function setUpServices(now: () => Date = () => NOW) {
  const repositories = createLocalRepositories(new MemoryStore(), content, { now });
  await repositories.players.findOrCreate(ME);
  await repositories.players.findOrCreate(OTHER);
  const units = new UnitsService(repositories);
  return {
    repositories,
    units,
    players: new PlayersService({ players: repositories.players, units, now }),
    progress: new ProgressService({ ...repositories, units }),
    feed: new FeedService({ ...repositories, units, postTranslations: content.postTranslations }),
  };
}
