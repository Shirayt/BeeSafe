/** Historical HTTP fixtures for v4 regression tests, using isolated local storage. */
import { resolveAuthProvider } from '../src/auth/resolve-auth-provider.ts';
import type { Config } from '../src/config/env.ts';
import { AuthController } from '../src/controllers/auth.controller.ts';
import { ClassAssignmentsController } from '../src/controllers/class-assignments.controller.ts';
import { ClassAssignmentsService } from '../src/services/class-assignments.service.ts';
import { FeedController } from '../src/controllers/feed.controller.ts';
import { MeController } from '../src/controllers/me.controller.ts';
import { UnitsController } from './controllers/units.controller.ts';
import type { UnitsHandlers } from '../src/routes/units.routes.ts';
import { loadReadyContent } from './content/ready-content.ts';
import type { Logger } from '../src/logger.ts';
import { createLocalRepositories } from './repositories/local/create-local-repositories.ts';
import { FileStore } from '../src/repositories/local/file-store.ts';
import { MemoryStore } from '../src/repositories/local/memory-store.ts';
import type { LegacyRepositories } from './repositories/units.repository.ts';
import { AuthService } from '../src/services/auth.service.ts';
import { FeedService } from '../src/services/feed.service.ts';
import { PlayersService } from '../src/services/players.service.ts';
import { ProgressService } from '../src/services/progress.service.ts';
import { assignableFromRepository } from './services/assignable-units.ts';
import { UnitsService } from './services/units.service.ts';

export interface Container {
  repositories: LegacyRepositories;
  /** The ready-made units a class can be assigned */
  readyUnitIds: string[];
  controllers: {
    auth: AuthController;
    units: UnitsHandlers;
    me: MeController;
    feed: FeedController;
    classAssignments: ClassAssignmentsController;
  };
}

export type { ContainerOptions } from '../src/container.ts';
import type { ContainerOptions } from '../src/container.ts';

export async function createContainer(
  config: Pick<
    Config,
    'DATA_STORE' | 'DATA_FILE' | 'SUPABASE_URL' | 'SUPABASE_PUBLISHABLE_KEY' | 'LOGIN_ID_HMAC_KEY'
  > &
    Partial<Pick<Config, 'NODE_ENV'>>,
  logger: Logger,
  { now = () => new Date(), testProvider }: ContainerOptions = {},
): Promise<Container> {
  const { DATA_STORE, DATA_FILE, LOGIN_ID_HMAC_KEY } = config;
  const production = config.NODE_ENV === 'production';
  const provider = resolveAuthProvider(config, testProvider);
  if (production || DATA_STORE === 'supabase') throw new Error('Legacy fixtures require local test storage');
  const content = await loadReadyContent();
  logger.info(
    { dataStore: DATA_STORE, ...(DATA_STORE === 'file' && { dataFile: DATA_FILE }) },
    `Data: ${String(content.units.length)} ready-made units (${String(content.unitTranslations.length)} translations) and ${String(content.feedPosts.length)} sample posts`,
  );
  const warn = (message: string): void => {
    logger.warn(message);
  };
  const store = DATA_STORE === 'file' ? await FileStore.open(DATA_FILE) : new MemoryStore();
  const repositories = createLocalRepositories(store, content, { now, warn });
  const { players } = repositories;
  const units = new UnitsService(repositories, content);
  const playersService = new PlayersService({ players, units, now });
  const progress = new ProgressService({ ...repositories, units });
  const feed = new FeedService({ ...repositories, units, postTranslations: content.postTranslations });
  return {
    repositories,
    readyUnitIds: content.units.map(({ unit }) => unit.id),
    controllers: {
      auth: new AuthController(new AuthService(repositories, provider, LOGIN_ID_HMAC_KEY, now), production),
      units: new UnitsController(units),
      me: new MeController(playersService, progress),
      feed: new FeedController(feed),
      classAssignments: new ClassAssignmentsController(
        new ClassAssignmentsService(repositories, assignableFromRepository(repositories.units)),
      ),
    },
  };
}
