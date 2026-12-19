/**
 * The composition root of the version 5 demo (docs/phone-catalog.md, step 9d): the same server, started with
 * UNITS_V5_DEMO, with units that are whole version 5 documents. The app starts in this mode or in the live one
 * (container.ts), and never both: nothing here reads a version 4 unit, and nothing in the live one reads a version 5 unit,
 * so there is no union, no conversion and no choice per unit.
 *
 * Its data is kept in memory only. It never touches Supabase, and never the live app's data file, so a demo cannot
 * write over what the live app saved.
 */
import type { Config } from './config/env.ts';
import { AuthController } from './controllers/auth.controller.ts';
import { ClassAssignmentsController } from './controllers/class-assignments.controller.ts';
import { FeedController } from './controllers/feed.controller.ts';
import { MeController } from './controllers/me.controller.ts';
import { UnitsV5Controller } from './controllers/units-v5.controller.ts';
import { loadReadyContentV5 } from './content/ready-content-v5.ts';
import { resolveAuthProvider, type Container, type ContainerOptions } from './container.ts';
import type { Logger } from './logger.ts';
import { createLocalSharedRepositories } from './repositories/local/create-local-repositories.ts';
import { LocalUnitsV5Repository } from './repositories/local/local-units-v5.repository.ts';
import { MemoryStore } from './repositories/local/memory-store.ts';
import type { SharedRepositories } from './repositories/repositories.ts';
import { AuthService } from './services/auth.service.ts';
import { ClassAssignmentsService } from './services/class-assignments.service.ts';
import { FeedService } from './services/feed.service.ts';
import { PlayersService } from './services/players.service.ts';
import { ProgressService } from './services/progress.service.ts';
import { UnitsV5Catalog } from './services/units-v5-catalog.service.ts';
import { UnitsV5Service } from './services/units-v5.service.ts';

/** The demo's container: everything of the live one, except the live units repository, which has no place here */
export interface ContainerV5 extends Omit<Container, 'repositories'> {
  repositories: SharedRepositories;
}

export async function createV5DemoContainer(
  config: Pick<Config, 'LOGIN_ID_HMAC_KEY' | 'SUPABASE_URL' | 'SUPABASE_PUBLISHABLE_KEY'> &
    Partial<Pick<Config, 'NODE_ENV' | 'DATA_STORE'>>,
  logger: Logger,
  { now = () => new Date(), testProvider }: ContainerOptions = {},
): Promise<ContainerV5> {
  /* Checked here as well as in the settings, so no caller can start a demo on the live data */
  if (config.NODE_ENV === 'production') throw new Error('The version 5 demo cannot run in production');
  if (config.DATA_STORE === 'supabase') throw new Error('The version 5 demo cannot use Supabase storage');
  const provider = resolveAuthProvider(config, testProvider);
  const ready = await loadReadyContentV5();
  logger.warn(
    `UNITS_V5_DEMO: ${String(ready.units.length)} ready-made version 5 units (${String(ready.translations.length)} translations), kept in memory only`,
  );
  const warn = (message: string): void => {
    logger.warn(message);
  };
  const repositories = createLocalSharedRepositories(
    new MemoryStore(),
    new Set(ready.units.map(({ id }) => id)),
    ready.feedPosts,
    { now, warn },
  );
  const savedUnits = new LocalUnitsV5Repository({ now, warn });
  const catalog = new UnitsV5Catalog({
    ready,
    assignments: repositories.assignments,
    units: new UnitsV5Service(savedUnits, {
      isAssigned: async (playerId, unitId) =>
        (await repositories.assignments.listActiveByStudent(playerId)).some((each) => each.unitId === unitId),
    }),
  });
  const playersService = new PlayersService({ players: repositories.players, units: catalog, now });
  const progress = new ProgressService({ ...repositories, units: catalog });
  const feed = new FeedService({ ...repositories, units: catalog, postTranslations: ready.postTranslations });
  return {
    repositories,
    readyUnitIds: ready.units.map(({ id }) => id),
    controllers: {
      auth: new AuthController(new AuthService(repositories, provider, config.LOGIN_ID_HMAC_KEY, now), false),
      units: new UnitsV5Controller(catalog),
      me: new MeController(playersService, progress),
      feed: new FeedController(feed),
      classAssignments: new ClassAssignmentsController(new ClassAssignmentsService(repositories, catalog)),
    },
  };
}
