/** Assembles the generic unit catalog and services for the configured storage backend. */
import type { Config } from './config/env.ts';
import { AuthController } from './controllers/auth.controller.ts';
import { ClassAssignmentsController } from './controllers/class-assignments.controller.ts';
import { FeedController } from './controllers/feed.controller.ts';
import { MeController } from './controllers/me.controller.ts';
import { UnitsV5Controller } from './controllers/units-v5.controller.ts';
import { loadReadyContentV5, type ReadyContentV5 } from './content/ready-content-v5.ts';
import { resolveAuthProvider } from './auth/resolve-auth-provider.ts';
import type { UnitsHandlers } from './routes/units.routes.ts';
import type { Logger } from './logger.ts';
import { createLocalSharedRepositories } from './repositories/local/create-local-shared-repositories.ts';
import { createPostgresSharedRepositories } from './repositories/postgres/create-postgres-shared-repositories.ts';
import { postgresDb, type Db } from './repositories/postgres/db.ts';
import { loadReadyUnitsV5 } from './repositories/postgres/postgres-ready-units-v5.ts';
import { PostgresUnitsV5Repository } from './repositories/postgres/postgres-units-v5.repository.ts';
import type { UnitsV5Repository } from './repositories/units-v5.repository.ts';
import type { AuthProvider } from './auth/auth-provider.ts';
import { LocalUnitsV5Repository } from './repositories/local/local-units-v5.repository.ts';
import { FileStore } from './repositories/local/file-store.ts';
import { MemoryStore } from './repositories/local/memory-store.ts';
import type { SharedRepositories } from './repositories/repositories.ts';
import { AuthService } from './services/auth.service.ts';
import { ClassAssignmentsService } from './services/class-assignments.service.ts';
import { FeedService } from './services/feed.service.ts';
import { PlayersService } from './services/players.service.ts';
import { ProgressService } from './services/progress.service.ts';
import { GENERATION_PLUGINS } from './generation/plugins.ts';
import {
  describeGeneration,
  resolveGeneration,
  UnavailableGeneration,
  type DraftWriter,
  type GenerationPlugins,
  type GenerationSettings,
} from './generation/setup.ts';
import { UnitGenerationService, type UnitGenerationOptions } from './services/unit-generation.service.ts';
import { UnitsV5Catalog } from './services/units-v5-catalog.service.ts';
import { UnitsV5Service } from './services/units-v5.service.ts';

export interface Container {
  repositories: SharedRepositories;
  readyUnitIds: string[];
  controllers: {
    auth: AuthController;
    units: UnitsHandlers;
    me: MeController;
    feed: FeedController;
    classAssignments: ClassAssignmentsController;
  };
}

export interface ContainerOptions {
  now?: () => Date;
  testProvider?: AuthProvider;
  generation?: Partial<UnitGenerationOptions>;
  plugins?: GenerationPlugins;
  /** A test database in place of DATABASE_URL. */
  db?: Db;
}

/** The generation settings, as each container takes them: all optional, the mock by default */
type GenerationConfig = Partial<GenerationSettings>;

async function createLocalContainer(
  config: Pick<Config, 'LOGIN_ID_HMAC_KEY' | 'SUPABASE_URL' | 'SUPABASE_PUBLISHABLE_KEY'> &
    Partial<Pick<Config, 'NODE_ENV' | 'DATA_STORE' | 'DATA_FILE'>> &
    GenerationConfig,
  logger: Logger,
  { now = () => new Date(), testProvider, generation, plugins }: ContainerOptions = {},
): Promise<Container> {
  if (config.NODE_ENV === 'production') throw new Error('The local store cannot run in production');
  const provider = resolveAuthProvider(config, testProvider);
  const ready = await loadReadyContentV5();
  logger.info(
    `${String(ready.units.length)} ready-made version 5 units (${String(ready.translations.length)} translations), from the content files`,
  );
  const warn = (message: string): void => {
    logger.warn(message);
  };
  /* The units a class can be assigned must exist, as Postgres's foreign key requires: the ready-made ones, and each one a
     teacher saves here (published units are assigned too, section 20 of docs/phone-catalog.md) */
  const unitIds = new Set(ready.units.map(({ id }) => id));
  const store =
    config.DATA_STORE === 'file' && config.DATA_FILE
      ? await FileStore.open(config.DATA_FILE)
      : new MemoryStore();
  const repositories = createLocalSharedRepositories(store, unitIds, ready.feedPosts, {
    now,
    warn,
  });
  return assemble({
    ready,
    repositories,
    savedUnits: new LocalUnitsV5Repository({ now, warn }, store),
    provider,
    hmacKey: config.LOGIN_ID_HMAC_KEY,
    production: false,
    now,
    drafts: draftWriter(config, plugins, generation, ready, logger),
  });
}

/** Validate and serve the unit catalog from the selected store. PostgreSQL startup performs no content writes. */
export async function createContainer(
  config: Pick<Config, 'LOGIN_ID_HMAC_KEY' | 'SUPABASE_URL' | 'SUPABASE_PUBLISHABLE_KEY'> &
    Partial<Pick<Config, 'NODE_ENV' | 'DATA_STORE' | 'DATA_FILE' | 'DATABASE_URL'>> &
    GenerationConfig,
  logger: Logger,
  options: ContainerOptions = {},
): Promise<Container> {
  const { now = () => new Date(), testProvider, generation, plugins, db: given } = options;
  if (!given && config.DATA_STORE !== 'supabase') return createLocalContainer(config, logger, options);
  if (!given && !config.DATABASE_URL) throw new Error('DATA_STORE=supabase needs DATABASE_URL');
  const warn = (message: string): void => {
    logger.warn(message);
  };
  /* The database gives the IDs and the times, so `now` does not reach it */
  const db = given ?? postgresDb(config.DATABASE_URL ?? '');
  const files = await loadReadyContentV5();
  const fromDb = await loadReadyUnitsV5(db, warn);
  const ready: ReadyContentV5 = {
    units: fromDb.units,
    translations: fromDb.translations,
    feedPosts: files.feedPosts,
    postTranslations: files.postTranslations,
  };
  /* Every reviewed document must be there: a unit or a translation left out (not converted, not approved, broken) would
     vanish from the classes it is assigned to while the server runs. In production it does not start; elsewhere it
     says which */
  const missing = [
    ...files.units.filter(({ id }) => !fromDb.units.some((unit) => unit.id === id)),
    ...files.translations.filter(
      ({ id, lang }) => !fromDb.translations.some((unit) => unit.id === id && unit.lang === lang),
    ),
  ].map(({ id, lang }) => `${id}/${lang}`);
  if (missing.length) {
    const message = `${String(missing.length)} of the ${String(files.units.length + files.translations.length)} reviewed version 5 documents are not ready in the database (${missing.join(', ')}). Run the conversion (convert-units-v5.ts)`;
    if (config.NODE_ENV === 'production') throw new Error(message);
    logger.warn(message);
  }
  const provider = resolveAuthProvider(config, testProvider);
  logger.info(
    `${String(ready.units.length)} ready-made version 5 units (${String(ready.translations.length)} translations), from the database`,
  );
  /* Every shared repository of the live app's Postgres set, without its version 4 units repository */
  const repositories = createPostgresSharedRepositories(db);
  return assemble({
    ready,
    repositories,
    savedUnits: new PostgresUnitsV5Repository(db, warn),
    provider,
    hmacKey: config.LOGIN_ID_HMAC_KEY,
    production: config.NODE_ENV === 'production',
    now,
    drafts: draftWriter(config, plugins, generation, ready, logger),
  });
}

/** Wire the same services and controllers for each storage backend. */
function assemble({
  ready,
  repositories,
  savedUnits,
  provider,
  hmacKey,
  production,
  now,
  drafts,
}: {
  ready: ReadyContentV5;
  repositories: SharedRepositories;
  savedUnits: UnitsV5Repository;
  provider: AuthProvider | null;
  hmacKey: string | undefined;
  production: boolean;
  now: () => Date;
  drafts: DraftWriter;
}): Container {
  const catalog = new UnitsV5Catalog({
    ready,
    assignments: repositories.assignments,
    units: new UnitsV5Service(savedUnits, {
      isAssigned: async (playerId, unitId) =>
        (await repositories.assignments.listActiveByStudent(playerId)).some((each) => each.unitId === unitId),
    }),
  });
  const playersService = new PlayersService({ players: repositories.players, units: catalog, now });
  const progress = new ProgressService({ ...repositories, units: catalog, client: 'v5' });
  const feed = new FeedService({ ...repositories, units: catalog, postTranslations: ready.postTranslations });
  return {
    repositories,
    readyUnitIds: ready.units.map(({ id }) => id),
    controllers: {
      auth: new AuthController(new AuthService(repositories, provider, hmacKey, now), production),
      units: new UnitsV5Controller(catalog, drafts),
      me: new MeController(playersService, progress),
      feed: new FeedController(feed),
      classAssignments: new ClassAssignmentsController(new ClassAssignmentsService(repositories, catalog)),
    },
  };
}

/**
 * Who writes AI drafts, from the settings (section 20, B4): the mock by default, a registered vendor with its moderator,
 * or no one, when a vendor is named without everything it needs. Logged once, without the key. A test may give its own
 * provider in `generation`, which takes the place of the settings
 */
function draftWriter(
  config: GenerationConfig,
  plugins: GenerationPlugins | undefined,
  generation: Partial<UnitGenerationOptions> | undefined,
  ready: ReadyContentV5,
  logger: Logger,
): DraftWriter {
  const setup = resolveGeneration(
    { ...config, GENERATION_PROVIDER: config.GENERATION_PROVIDER ?? 'mock' },
    plugins ?? GENERATION_PLUGINS,
  );
  const provider = generation?.provider ?? (setup.kind === 'off' ? undefined : setup.provider);
  if (!provider) {
    logger.warn(describeGeneration(setup));
    return new UnavailableGeneration(setup.kind === 'off' ? setup.reason : 'unknown_provider');
  }
  logger.info(describeGeneration(setup));
  return new UnitGenerationService({
    ...(setup.kind === 'model' && { moderator: setup.moderator }),
    reference: (lang) => ready.units.find((unit) => unit.lang === lang),
    logger,
    ...generation,
    provider,
  });
}
