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
import { CHAT_REQUEST_LIMITS, ChatLimits } from './queenb/chat-limits.ts';
import { GameContextBuilder } from './queenb/context/game-context-builder.ts';
import type { ChatProvider } from './queenb/chat-provider.ts';
import { FakeChatProvider } from './queenb/fake-chat-provider.ts';
import { GeminiChatProvider } from './queenb/gemini-chat-provider.ts';
import { OpenAIChatProvider } from './queenb/openai-chat-provider.ts';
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
  /** Writes QueenB's replies, in place of the one QUEENB_CHAT_PROVIDER names (the fake one by default) */
  chatProvider?: ChatProvider;
  /** The chat's limits, in place of the default ones: the AI's, and every message's */
  chatLimits?: ChatLimits;
  chatRequestLimits?: ChatLimits;
  /** Each chat reply says how it was made (QueenbChatDebug). For the local development server only; off in production */
  chatDebug?: boolean;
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
    Partial<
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
    >,
  logger: Logger,
  {
    now = () => new Date(),
    testProvider,
    chatProvider,
    chatLimits = new ChatLimits(),
    chatRequestLimits = new ChatLimits(CHAT_REQUEST_LIMITS),
    chatDebug = false,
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
  const chat = chatProvider ?? chatProviderFor(config);
  const queenbChat = new QueenbChatService({
    provider: chat,
    limits: chatLimits,
    requestLimits: chatRequestLimits,
    context: new GameContextBuilder({
      units,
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

/**
 * The provider QUEENB_CHAT_PROVIDER names: the fake one unless it says openai or gemini. Gemini is for local tests
 * only (its free tier may use what it is sent), and OpenAI is too until the chat is approved for students, so
 * production refuses both, whether the chat is on or not
 */
function chatProviderFor(
  config: Partial<
    Pick<
      Config,
      | 'NODE_ENV'
      | 'QUEENB_CHAT_PROVIDER'
      | 'GEMINI_API_KEY'
      | 'GEMINI_MODEL'
      | 'GEMINI_THINKING_LEVEL'
      | 'OPENAI_API_KEY'
      | 'OPENAI_MODEL'
      | 'OPENAI_REASONING_EFFORT'
    >
  >,
): ChatProvider {
  if (config.QUEENB_CHAT_PROVIDER === 'openai') {
    /* Not yet for students: remove this line only after the chat is approved (docs/todo.md) */
    if (config.NODE_ENV === 'production')
      throw new Error('QUEENB_CHAT_PROVIDER=openai is for local testing until the chat is approved');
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
