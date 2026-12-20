/**
 * The composition roots of version 5, where units are whole version 5 documents. Two of them, built the same way:
 * - the demo (docs/phone-catalog.md, step 9d), started with UNITS_V5_DEMO: data in memory only. It never touches Supabase,
 *   and never the live app's data file, so a demo cannot write over what the live app saved.
 * - the version 5 server (section 20, B3), started with UNITS_V5: data in Postgres. Its ready-made units are the version 5
 *   documents the conversion wrote into the database (convert-units-v5.ts), and teachers' units are saved there too, so
 *   they survive a restart. It never runs the version 4 content sync, so starting it cannot overwrite a row.
 *
 * The app starts in one of these modes or in the live one (container.ts), and never two: nothing here reads a version 4
 * unit, and nothing in the live one reads a version 5 unit, so there is no union, no conversion and no choice per unit.
 */
import type { Config } from './config/env.ts';
import { AuthController } from './controllers/auth.controller.ts';
import { ClassAssignmentsController } from './controllers/class-assignments.controller.ts';
import { FeedController } from './controllers/feed.controller.ts';
import { MeController } from './controllers/me.controller.ts';
import { UnitsV5Controller } from './controllers/units-v5.controller.ts';
import { loadReadyContentV5, type ReadyContentV5 } from './content/ready-content-v5.ts';
import { resolveAuthProvider, type Container, type ContainerOptions } from './container.ts';
import type { Logger } from './logger.ts';
import { createLocalSharedRepositories } from './repositories/local/create-local-repositories.ts';
import { createPostgresRepositories } from './repositories/postgres/create-postgres-repositories.ts';
import { postgresDb, type Db } from './repositories/postgres/db.ts';
import { loadReadyUnitsV5 } from './repositories/postgres/postgres-ready-units-v5.ts';
import { PostgresUnitsV5Repository } from './repositories/postgres/postgres-units-v5.repository.ts';
import type { UnitsV5Repository } from './repositories/units-v5.repository.ts';
import type { AuthProvider } from './auth/auth-provider.ts';
import { LocalUnitsV5Repository } from './repositories/local/local-units-v5.repository.ts';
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

/** The demo's container: everything of the live one, except the live units repository, which has no place here */
export interface ContainerV5 extends Omit<Container, 'repositories'> {
  repositories: SharedRepositories;
}

/** What a test may replace in the demo: the writer of drafts, its limits and its times, and the registered vendors */
export interface V5DemoOptions extends ContainerOptions {
  generation?: Partial<UnitGenerationOptions>;
  /** In place of generation/plugins.ts */
  plugins?: GenerationPlugins;
}

/** The generation settings, as each container takes them: all optional, the mock by default */
type GenerationConfig = Partial<GenerationSettings>;

export async function createV5DemoContainer(
  config: Pick<Config, 'LOGIN_ID_HMAC_KEY' | 'SUPABASE_URL' | 'SUPABASE_PUBLISHABLE_KEY'> &
    Partial<Pick<Config, 'NODE_ENV' | 'DATA_STORE'>> &
    GenerationConfig,
  logger: Logger,
  { now = () => new Date(), testProvider, generation, plugins }: V5DemoOptions = {},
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
  /* The units a class can be assigned must exist, as Postgres's foreign key requires: the ready-made ones, and each one a
     teacher saves here (published units are assigned too, section 20 of docs/phone-catalog.md) */
  const unitIds = new Set(ready.units.map(({ id }) => id));
  const repositories = createLocalSharedRepositories(new MemoryStore(), unitIds, ready.feedPosts, {
    now,
    warn,
  });
  return assemble({
    ready,
    repositories,
    savedUnits: new LocalUnitsV5Repository({ now, warn, onCreated: (id) => unitIds.add(id) }),
    provider,
    hmacKey: config.LOGIN_ID_HMAC_KEY,
    production: false,
    now,
    drafts: draftWriter(config, plugins, generation, ready, logger),
  });
}

/** What a test may replace in the version 5 server: the database, and what the demo lets it replace */
export interface V5Options extends V5DemoOptions {
  /** The database, in place of DATABASE_URL: PGlite in the tests */
  db?: Db;
}

/**
 * The version 5 server on Postgres (UNITS_V5). The ready-made units are read from the database once, at the start: only
 * approved version 5 documents (loadReadyUnitsV5). The educator feed's sample posts are the ones already in the
 * database, and their translations come from the content files, as in the demo. Nothing is written when it starts
 */
export async function createV5Container(
  config: Pick<Config, 'LOGIN_ID_HMAC_KEY' | 'SUPABASE_URL' | 'SUPABASE_PUBLISHABLE_KEY'> &
    Partial<Pick<Config, 'NODE_ENV' | 'DATA_STORE' | 'DATABASE_URL'>> &
    GenerationConfig,
  logger: Logger,
  { now = () => new Date(), testProvider, generation, plugins, db: given }: V5Options = {},
): Promise<ContainerV5> {
  if (!given && (config.DATA_STORE !== 'supabase' || !config.DATABASE_URL))
    throw new Error('UNITS_V5 keeps its data in Postgres: it needs DATA_STORE=supabase and DATABASE_URL');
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
    const message = `UNITS_V5: ${String(missing.length)} of the ${String(files.units.length + files.translations.length)} reviewed version 5 documents are not ready in the database (${missing.join(', ')}). Run the conversion (convert-units-v5.ts)`;
    if (config.NODE_ENV === 'production') throw new Error(message);
    logger.warn(message);
  }
  const provider = resolveAuthProvider(config, testProvider);
  logger.info(
    `UNITS_V5: ${String(ready.units.length)} ready-made version 5 units (${String(ready.translations.length)} translations), from the database`,
  );
  /* Every shared repository of the live app's Postgres set, without its version 4 units repository */
  const { units: _v4Units, ...repositories } = createPostgresRepositories(db, warn);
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

/** The services and controllers of version 5, the same for the demo and the server: only where the data is kept differs */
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
}): ContainerV5 {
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
