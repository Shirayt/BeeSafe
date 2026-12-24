/** Assembles the generic unit catalog and services for the configured storage backend. */
import { QueenbController } from './controllers/queenb.controller.ts';
import { QueenbChatService } from './services/queenb-chat.service.ts';
import { CHAT_REQUEST_LIMITS, ChatLimits } from './queenb/chat-limits.ts';
import { GameContextBuilder } from './queenb/context/game-context-builder.ts';
import type { ChatProvider } from './queenb/chat-provider.ts';
import { FakeChatProvider } from './queenb/fake-chat-provider.ts';
import { GeminiChatProvider } from './queenb/gemini-chat-provider.ts';
import { OpenAIChatProvider } from './queenb/openai-chat-provider.ts';
import type { Config } from './config/env.ts';
import { AuthController } from './controllers/auth.controller.ts';
import { ClassAssignmentsController } from './controllers/class-assignments.controller.ts';
import { ClassInsightsController } from './controllers/class-insights.controller.ts';
import { ClassLessonsController } from './controllers/class-lessons.controller.ts';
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
import { ClassInsightsService } from './services/class-insights.service.ts';
import { ClassLessonsService, type LessonModel } from './services/class-lessons.service.ts';
import { FeedService } from './services/feed.service.ts';
import { LessonLimits } from './services/lesson-limits.ts';
import { PlayersService } from './services/players.service.ts';
import { ProgressService } from './services/progress.service.ts';
import { BaseLessonCatalog, loadBaseLessons } from './lessons/base-lesson-catalog.ts';
import { GENERATION_PLUGINS } from './generation/plugins.ts';
import {
  describeGeneration,
  resolveGeneration,
  UnavailableGeneration,
  type DraftWriter,
  type GenerationPlugins,
  type GenerationSettings,
  type GenerationSetup,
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
    classInsights: ClassInsightsController;
    classLessons: ClassLessonsController;
    queenb: QueenbController;
  };
}

export interface ContainerOptions {
  now?: () => Date;
  testProvider?: AuthProvider;
  generation?: Partial<UnitGenerationOptions>;
  plugins?: GenerationPlugins;
  /** Writes QueenB's replies, in place of the one QUEENB_CHAT_PROVIDER names (the fake one by default) */
  chatProvider?: ChatProvider;
  /** The chat's limits, in place of the default ones: the AI's, and every message's */
  chatLimits?: ChatLimits;
  chatRequestLimits?: ChatLimits;
  /** Each chat reply says how it was made (QueenbChatDebug). For the local development server only; off in production */
  chatDebug?: boolean;
  /** A test database in place of DATABASE_URL. */
  db?: Db;
}

/** The generation settings, as each container takes them: all optional, the mock by default */
type GenerationConfig = Partial<GenerationSettings>;

type ChatConfig = Partial<
  Pick<
    Config,
    | 'NODE_ENV'
    | 'QUEENB_CHAT_ENABLED'
    | 'QUEENB_CHAT_PROVIDER'
    | 'GEMINI_API_KEY'
    | 'GEMINI_MODEL'
    | 'GEMINI_THINKING_LEVEL'
    | 'OPENAI_API_KEY'
    | 'OPENAI_MODEL'
    | 'OPENAI_REASONING_EFFORT'
    | 'QUEENB_CHAT_CONTEXT'
  >
>;

interface ChatSetup {
  config: ChatConfig;
  options: ContainerOptions;
  logger: Logger;
  provider: ChatProvider;
}

async function createLocalContainer(
  config: Pick<Config, 'LOGIN_ID_HMAC_KEY' | 'SUPABASE_URL' | 'SUPABASE_PUBLISHABLE_KEY'> &
    Partial<Pick<Config, 'NODE_ENV' | 'DATA_STORE' | 'DATA_FILE'>> &
    GenerationConfig &
    ChatConfig,
  logger: Logger,
  options: ContainerOptions,
  chat: ChatSetup,
): Promise<Container> {
  const { now = () => new Date(), testProvider, generation, plugins } = options;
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
  const setup = generationSetup(config, plugins);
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
    drafts: draftWriter(setup, generation, logger),
    baseLessons: await baseLessonCatalog(logger),
    lessonModel: lessonModelOf(setup, logger),
    chat,
  });
}

/** Validate and serve the unit catalog from the selected store. PostgreSQL startup performs no content writes. */
export async function createContainer(
  config: Pick<Config, 'LOGIN_ID_HMAC_KEY' | 'SUPABASE_URL' | 'SUPABASE_PUBLISHABLE_KEY'> &
    Partial<Pick<Config, 'NODE_ENV' | 'DATA_STORE' | 'DATA_FILE' | 'DATABASE_URL'>> &
    GenerationConfig &
    ChatConfig,
  logger: Logger,
  options: ContainerOptions = {},
): Promise<Container> {
  const { now = () => new Date(), testProvider, generation, plugins, db: given } = options;
  const chat = { config, options, logger, provider: options.chatProvider ?? chatProviderFor(config) };
  if (!given && config.DATA_STORE !== 'supabase') return createLocalContainer(config, logger, options, chat);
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
    const message = `${String(missing.length)} of the ${String(files.units.length + files.translations.length)} reviewed version 5 documents are not ready in the database (${missing.join(', ')}). Load the reviewed translations before starting the server`;
    if (config.NODE_ENV === 'production') throw new Error(message);
    logger.warn(message);
  }
  const provider = resolveAuthProvider(config, testProvider);
  logger.info(
    `${String(ready.units.length)} ready-made version 5 units (${String(ready.translations.length)} translations), from the database`,
  );
  const setup = generationSetup(config, plugins);
  const repositories = createPostgresSharedRepositories(db);
  return assemble({
    ready,
    repositories,
    savedUnits: new PostgresUnitsV5Repository(db, warn),
    provider,
    hmacKey: config.LOGIN_ID_HMAC_KEY,
    production: config.NODE_ENV === 'production',
    now,
    drafts: draftWriter(setup, generation, logger),
    baseLessons: await baseLessonCatalog(logger),
    lessonModel: lessonModelOf(setup, logger),
    chat,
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
  baseLessons,
  lessonModel,
  chat: { config, options, logger, provider: chat },
}: {
  ready: ReadyContentV5;
  repositories: SharedRepositories;
  savedUnits: UnitsV5Repository;
  provider: AuthProvider | null;
  hmacKey: string | undefined;
  production: boolean;
  now: () => Date;
  drafts: DraftWriter;
  baseLessons: BaseLessonCatalog;
  lessonModel: LessonModel | null;
  chat: ChatSetup;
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
  const progress = new ProgressService({ ...repositories, units: catalog });
  const feed = new FeedService({ ...repositories, units: catalog, postTranslations: ready.postTranslations });
  const {
    chatLimits = new ChatLimits(),
    chatRequestLimits = new ChatLimits(CHAT_REQUEST_LIMITS),
    chatDebug = false,
  } = options;
  const queenbChat = new QueenbChatService({
    provider: chat,
    limits: chatLimits,
    requestLimits: chatRequestLimits,
    context: new GameContextBuilder({
      units: catalog,
      players: playersService,
      progress,
      accounts: repositories.accounts,
    }),
    enabled: config.QUEENB_CHAT_ENABLED ?? false,
    now,
    strategy: config.QUEENB_CHAT_CONTEXT ?? 'whole',
    /* Never in production, whatever a script asks */
    debug: chatDebug && !production,
  });
  if (config.QUEENB_CHAT_ENABLED)
    logger.info(
      {
        chatProvider: chat.name,
        chatContext: config.QUEENB_CHAT_CONTEXT ?? 'whole',
        ...((chat instanceof GeminiChatProvider || chat instanceof OpenAIChatProvider) && {
          model: chat.model,
        }),
      },
      'The chat with QueenB is on',
    );
  return {
    repositories,
    readyUnitIds: ready.units.map(({ id }) => id),
    controllers: {
      auth: new AuthController(new AuthService(repositories, provider, hmacKey, now), production),
      units: new UnitsV5Controller(catalog, drafts),
      me: new MeController(playersService, progress),
      feed: new FeedController(feed),
      classAssignments: new ClassAssignmentsController(new ClassAssignmentsService(repositories, catalog)),
      classInsights: new ClassInsightsController(new ClassInsightsService(repositories, now, logger)),
      classLessons: new ClassLessonsController(
        new ClassLessonsService({
          repos: repositories,
          units: catalog,
          baseLessons,
          allowDrafts: !production,
          ai: lessonModel,
          limits: new LessonLimits(now),
          logger,
        }),
      ),
      queenb: new QueenbController(queenbChat),
    },
  };
}

/** The model connection of the settings, resolved once: unit generation and the class lessons share it */
const generationSetup = (config: GenerationConfig, plugins: GenerationPlugins | undefined): GenerationSetup =>
  resolveGeneration(
    { ...config, GENERATION_PROVIDER: config.GENERATION_PROVIDER ?? 'mock' },
    plugins ?? GENERATION_PLUGINS,
  );

/** What adapts the class lessons: unit generation's model, or `null`, and then every lesson is the base text */
function lessonModelOf(setup: GenerationSetup, logger: Logger): LessonModel | null {
  if (setup.kind !== 'model') return null;
  const { transport, model } = setup;
  if (transport.moderator) return { transport, model };
  logger.warn('Class lessons are not adapted by AI: the model connection has no moderator');
  return null;
}

/** The base lessons of the content files. A broken file turns the lessons off, and never stops the server */
async function baseLessonCatalog(logger: Logger): Promise<BaseLessonCatalog> {
  try {
    return new BaseLessonCatalog(await loadBaseLessons());
  } catch (error) {
    logger.error({ err: error }, 'The base lessons could not be loaded: no class lesson can be created');
    return new BaseLessonCatalog([]);
  }
}

/**
 * Who writes AI drafts, from the settings (section 20, B4): the mock by default, a registered vendor with its moderator,
 * or no one, when a vendor is named without everything it needs. Logged once, without the key. A test may give its own
 * provider in `generation`, which takes the place of the settings
 */
function draftWriter(
  setup: GenerationSetup,
  generation: Partial<UnitGenerationOptions> | undefined,
  logger: Logger,
): DraftWriter {
  const provider = generation?.provider ?? (setup.kind === 'off' ? undefined : setup.provider);
  if (!provider) {
    logger.warn(describeGeneration(setup));
    return new UnavailableGeneration(setup.kind === 'off' ? setup.reason : 'unknown_provider');
  }
  logger.info(describeGeneration(setup));
  return new UnitGenerationService({
    ...(setup.kind === 'model' && { moderator: setup.moderator }),
    logger,
    ...generation,
    provider,
  });
}

/**
 * OpenAI is available in production. Gemini is restricted to local tests, and the fake provider is the default.
 * QUEENB_CHAT_ENABLED controls whether the configured provider can receive chat requests.
 */
function chatProviderFor(config: ChatConfig): ChatProvider {
  if (config.QUEENB_CHAT_PROVIDER === 'openai') {
    if (!config.OPENAI_API_KEY) throw new Error('QUEENB_CHAT_PROVIDER=openai needs OPENAI_API_KEY');
    return new OpenAIChatProvider({
      apiKey: config.OPENAI_API_KEY,
      model: config.OPENAI_MODEL,
      reasoningEffort: config.OPENAI_REASONING_EFFORT,
    });
  }
  if (config.QUEENB_CHAT_PROVIDER !== 'gemini') return new FakeChatProvider();
  if (config.NODE_ENV === 'production')
    throw new Error('QUEENB_CHAT_PROVIDER=gemini is for local testing only');
  if (!config.GEMINI_API_KEY) throw new Error('QUEENB_CHAT_PROVIDER=gemini needs GEMINI_API_KEY');
  return new GeminiChatProvider({
    apiKey: config.GEMINI_API_KEY,
    model: config.GEMINI_MODEL,
    thinkingLevel: config.GEMINI_THINKING_LEVEL,
  });
}
