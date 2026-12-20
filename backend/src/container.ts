/**
 * The composition root: the one place that decides which implementation each part gets, and builds everything
 * once, when the server starts: the repositories, then the services that use them, then the controllers that use
 * the services. Nothing else imports an implementation; everything else gets what it needs passed in.
 */
import type { AuthProvider } from './auth/auth-provider.ts';
import { supabaseAuthProvider } from './auth/supabase-auth-provider.ts';
import type { Config } from './config/env.ts';
import { AuthController } from './controllers/auth.controller.ts';
import { ClassAssignmentsController } from './controllers/class-assignments.controller.ts';
import { ClassAssignmentsService } from './services/class-assignments.service.ts';
import { FeedController } from './controllers/feed.controller.ts';
import { MeController } from './controllers/me.controller.ts';
import { QueenbController } from './controllers/queenb.controller.ts';
import { UnitsController } from './controllers/units.controller.ts';
import { loadReadyContent } from './content/ready-content.ts';
import type { Logger } from './logger.ts';
import { createLocalRepositories } from './repositories/local/create-local-repositories.ts';
import { FileStore } from './repositories/local/file-store.ts';
import { MemoryStore } from './repositories/local/memory-store.ts';
import { createPostgresRepositories } from './repositories/postgres/create-postgres-repositories.ts';
import { postgresDb } from './repositories/postgres/db.ts';
import { ChatLimits } from './queenb/chat-limits.ts';
import { GameContextBuilder } from './queenb/context/game-context-builder.ts';
import type { ChatProvider } from './queenb/chat-provider.ts';
import { FakeChatProvider } from './queenb/fake-chat-provider.ts';
import { syncReadyContent } from './repositories/postgres/sync-ready-content.ts';
import type { Repositories } from './repositories/repositories.ts';
import { AuthService } from './services/auth.service.ts';
import { FeedService } from './services/feed.service.ts';
import { PlayersService } from './services/players.service.ts';
import { ProgressService } from './services/progress.service.ts';
import { QueenbChatService } from './services/queenb-chat.service.ts';
import { UnitsService } from './services/units.service.ts';

export interface Container {
  repositories: Repositories;
  controllers: {
    auth: AuthController;
    units: UnitsController;
    me: MeController;
    feed: FeedController;
    classAssignments: ClassAssignmentsController;
    queenb: QueenbController;
  };
}

/** The parts the container takes from outside, so tests can fix them */
export interface ContainerOptions {
  now?: () => Date;
  /** Checks passwords in place of Supabase. Refused unless NODE_ENV is `test` */
  testProvider?: AuthProvider;
  /** Writes QueenB's replies. The fake one by default: no AI service is called yet */
  chatProvider?: ChatProvider;
  /** The chat's limits, in place of the default ones */
  chatLimits?: ChatLimits;
}

export async function createContainer(
  config: Pick<
    Config,
    | 'DATA_STORE'
    | 'DATA_FILE'
    | 'DATABASE_URL'
    | 'SUPABASE_URL'
    | 'SUPABASE_PUBLISHABLE_KEY'
    | 'LOGIN_ID_HMAC_KEY'
  > &
    Partial<Pick<Config, 'NODE_ENV' | 'QUEENB_CHAT_ENABLED'>>,
  logger: Logger,
  {
    now = () => new Date(),
    testProvider,
    chatProvider = new FakeChatProvider(),
    chatLimits = new ChatLimits(),
  }: ContainerOptions = {},
): Promise<Container> {
  const { DATA_STORE, DATA_FILE, DATABASE_URL, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, LOGIN_ID_HMAC_KEY } =
    config;
  const production = config.NODE_ENV === 'production';
  if (testProvider && config.NODE_ENV !== 'test')
    throw new Error('Test authentication is restricted to tests');
  const provider =
    testProvider ??
    (SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
      ? supabaseAuthProvider(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
      : null);
  if (production && (!provider || !LOGIN_ID_HMAC_KEY))
    throw new Error('Production needs SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and LOGIN_ID_HMAC_KEY');
  const content = await loadReadyContent();
  logger.info(
    { dataStore: DATA_STORE, ...(DATA_STORE === 'file' && { dataFile: DATA_FILE }) },
    `Data: ${String(content.units.length)} ready-made units (${String(content.unitTranslations.length)} translations) and ${String(content.feedPosts.length)} sample posts`,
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
  const feed = new FeedService({ ...repositories, units, postTranslations: content.postTranslations });
  const queenbChat = new QueenbChatService({
    provider: chatProvider,
    limits: chatLimits,
    context: new GameContextBuilder({ units, players: playersService, progress }),
    enabled: config.QUEENB_CHAT_ENABLED ?? false,
    now,
  });
  if (config.QUEENB_CHAT_ENABLED)
    logger.info({ chatProvider: chatProvider.name }, 'The chat with QueenB is on');
  return {
    repositories,
    controllers: {
      auth: new AuthController(new AuthService(repositories, provider, LOGIN_ID_HMAC_KEY, now), production),
      units: new UnitsController(units),
      me: new MeController(playersService, progress),
      feed: new FeedController(feed),
      classAssignments: new ClassAssignmentsController(new ClassAssignmentsService(repositories)),
      queenb: new QueenbController(queenbChat),
    },
  };
}
