/**
 * The composition root: the one place that decides which implementation each part gets, and builds everything
 * once, when the server starts: the repositories, then the services that use them, then the controllers that use
 * the services. Nothing else imports an implementation; everything else gets what it needs passed in.
 */
import type { Config } from './config/env.ts';
import { FeedController } from './controllers/feed.controller.ts';
import { MeController } from './controllers/me.controller.ts';
import { UnitsController } from './controllers/units.controller.ts';
import { loadReadyContent } from './content/ready-content.ts';
import type { Logger } from './logger.ts';
import { createLocalRepositories } from './repositories/local/create-local-repositories.ts';
import { FileStore } from './repositories/local/file-store.ts';
import { MemoryStore } from './repositories/local/memory-store.ts';
import { createPostgresRepositories } from './repositories/postgres/create-postgres-repositories.ts';
import { postgresDb } from './repositories/postgres/db.ts';
import { syncReadyContent } from './repositories/postgres/sync-ready-content.ts';
import type { Repositories } from './repositories/repositories.ts';
import { FeedService } from './services/feed.service.ts';
import { PlayersService } from './services/players.service.ts';
import { ProgressService } from './services/progress.service.ts';
import { UnitsService } from './services/units.service.ts';

export interface Container {
  repositories: Repositories;
  controllers: {
    units: UnitsController;
    me: MeController;
    feed: FeedController;
  };
}

/** The parts the container takes from outside, so tests can fix them */
export interface ContainerOptions {
  now?: () => Date;
}

export async function createContainer(
  { DATA_STORE, DATA_FILE, DATABASE_URL }: Pick<Config, 'DATA_STORE' | 'DATA_FILE' | 'DATABASE_URL'>,
  logger: Logger,
  { now = () => new Date() }: ContainerOptions = {},
): Promise<Container> {
  const content = await loadReadyContent();
  logger.info(
    { dataStore: DATA_STORE, ...(DATA_STORE === 'file' && { dataFile: DATA_FILE }) },
    `Data: ${String(content.units.length)} ready-made units and ${String(content.feedPosts.length)} sample posts`,
  );
  const warn = (message: string): void => {
    logger.warn(message);
  };
  const repositories = await createRepositories();
  async function createRepositories(): Promise<Repositories> {
    if (DATA_STORE === 'supabase') {
      if (!DATABASE_URL) throw new Error('DATA_STORE=supabase needs DATABASE_URL');
      /* The database gives the IDs and the times, so `now` does not reach it */
      const db = postgresDb(DATABASE_URL);
      await syncReadyContent(db, content);
      return createPostgresRepositories(db, warn);
    }
    const store = DATA_STORE === 'file' ? await FileStore.open(DATA_FILE) : new MemoryStore();
    return createLocalRepositories(store, content, { now, warn });
  }
  const { players } = repositories;
  const units = new UnitsService(repositories);
  const playersService = new PlayersService({ players, units, now });
  const progress = new ProgressService({ ...repositories, units });
  const feed = new FeedService({ ...repositories, units });
  return {
    repositories,
    controllers: {
      units: new UnitsController(units),
      me: new MeController(playersService, progress),
      feed: new FeedController(feed),
    },
  };
}
