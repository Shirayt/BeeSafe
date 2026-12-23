/**
 * The server's settings, read from the environment once, when it starts. `node --env-file-if-exists=.env` puts
 * backend/.env into the environment first; backend/.env.example lists every setting.
 *
 * Every setting is checked here. A wrong one stops the server with every problem listed, rather than failing
 * later, on the first request that needs it.
 */
import { resolve } from 'node:path';
import { z } from 'zod';
import { DEFAULT_DATA_FILE } from './paths.ts';
import { OPENAI_REASONING_EFFORTS } from '../queenb/openai-chat-provider.ts';

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    /* Only this computer by default: the app is not put on a network before there is login */
    HOST: z.string().min(1).default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
    /* The client's address, the one origin allowed to call the API from a browser (CORS) */
    /* Kept as an origin (scheme, host and port), as a browser sends it: a trailing slash or a path would match
     no request */
    CLIENT_ORIGIN: z
      .url({ protocol: /^https?$/ })
      .default('http://localhost:5173')
      .transform((url) => new URL(url).origin),
    DATA_STORE: z.enum(['file', 'memory', 'supabase']).default('file'),
    DATA_FILE: z
      .string()
      .min(1)
      .default(DEFAULT_DATA_FILE)
      .transform((file) => resolve(file)),
    /* Supabase's connection string, with its password: only in backend/.env, never in git */
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }).optional(),
    /* The built client (frontend/dist), served by this server at the same origin as /api. Unset in development,
       where Vite serves the client */
    CLIENT_DIR: z
      .string()
      .min(1)
      .transform((dir) => resolve(dir))
      .optional(),
    /* How many proxies stand in front of the server: 0 on this computer, usually 1 at a hosting service. Too high
       a number lets a client make up its address, and so pass the login limit */
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    /* Login. Optional in development, where login then answers 503; production does not start without them */
    SUPABASE_URL: z.url({ protocol: /^https$/ }).optional(),
    SUPABASE_PUBLISHABLE_KEY: z.string().startsWith('sb_publishable_').optional(),
    LOGIN_ID_HMAC_KEY: z
      .string()
      .regex(/^[0-9a-f]{64}$/)
      .optional(),
    LOG_LEVEL: z.enum(LOG_LEVELS).default('info'),
    /* Who writes AI drafts (section 20, B4): `mock`, or a vendor registered in generation/plugins.ts. A vendor needs the
       three below too; with any missing, generation is off and the rest of the server runs. The key only in backend/.env
       or the host's secret settings, never in git. Names are not checked here: an unknown one turns generation off
       (generation/setup.ts), and never stops the server */
    GENERATION_PROVIDER: z.string().trim().min(1).default('mock'),
    GENERATION_MODEL: z.string().min(1).optional(),
    GENERATION_API_KEY: z.string().min(1).optional(),
    GENERATION_MODERATOR: z.string().trim().min(1).optional(),
    GENERATION_REASONING_EFFORT: z.string().optional(),
    /* The chat with QueenB (POST /api/queenb/chat). Off until it is ready: while off it answers 503 and the client
       keeps to her ready-made answers. true or false */
    QUEENB_CHAT_ENABLED: z.stringbool().default(false),
    /* The class's topics (docs/class-topic-alerts.md): a student's device sends the topic of a message to QueenB,
       never its words, and the teacher sees how many students raised each topic. Off until its words and thresholds
       are approved: while off, nothing is kept and the teacher sees nothing. true or false */
    CLASS_TOPIC_ALERTS: z.stringbool().default(false),
    /* Exact counts of the class's topics, for the local demo only (npm run dev:alerts). Off, the default, counts
       are rounded down to fives ("at least 15"), so one more student does not show. true or false */
    CLASS_TOPIC_EXACT_COUNTS: z.stringbool().default(false),
    /* Who writes her replies: `fake` (no AI service, the default), `openai` (OpenAI's Responses API, the team's
       paid key) or `gemini` (Google's Gemini API, for local tests with synthetic messages on the free tier: Google
       may use what it is sent) */
    QUEENB_CHAT_PROVIDER: z.enum(['fake', 'openai', 'gemini']).default('fake'),
    /* The OpenAI API key, from platform.openai.com: only in backend/.env, never in git, never logged */
    OPENAI_API_KEY: z.string().min(1).optional(),
    /* An OpenAI model; gpt-6-luna by default (openai-chat-provider.ts) */
    OPENAI_MODEL: z
      .string()
      .regex(/^[\w.-]{1,80}$/)
      .optional(),
    /* How much a reasoning model thinks before it replies: none by default (no reasoning tokens). Some models take
       only low or more */
    OPENAI_REASONING_EFFORT: z.enum(OPENAI_REASONING_EFFORTS).optional(),
    /* The Gemini API key, from Google AI Studio: only in backend/.env, never in git, never logged */
    GEMINI_API_KEY: z.string().min(1).optional(),
    /* A Gemini model of the free tier; gemini-3.5-flash-lite by default */
    GEMINI_MODEL: z
      .string()
      .regex(/^[\w.-]{1,80}$/)
      .optional(),
    /* How much a Gemini 3 model thinks before it replies: MINIMAL by default (fewest tokens); LOW or MEDIUM may write
       more carefully, and the thinking tokens are billed as output */
    GEMINI_THINKING_LEVEL: z.enum(['MINIMAL', 'LOW', 'MEDIUM']).optional(),
    /* What a provider is sent with each message: `whole` (the same concise game context, and the model decides
       whether it is relevant; the default) or `classified` (the context the keyword classification chooses) */
    QUEENB_CHAT_CONTEXT: z.enum(['whole', 'classified']).default('whole'),
  })
  .refine((env) => env.QUEENB_CHAT_PROVIDER !== 'openai' || env.OPENAI_API_KEY !== undefined, {
    error: 'QUEENB_CHAT_PROVIDER=openai needs OPENAI_API_KEY',
    path: ['OPENAI_API_KEY'],
  })
  .refine((env) => env.QUEENB_CHAT_PROVIDER !== 'gemini' || env.GEMINI_API_KEY !== undefined, {
    error: 'QUEENB_CHAT_PROVIDER=gemini needs GEMINI_API_KEY',
    path: ['GEMINI_API_KEY'],
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.DATA_STORE === 'supabase', {
    error: 'Production needs DATA_STORE=supabase',
    path: ['DATA_STORE'],
  })
  .refine((env) => env.DATA_STORE !== 'supabase' || env.DATABASE_URL !== undefined, {
    error: 'DATA_STORE=supabase needs DATABASE_URL, the connection string from Supabase',
    path: ['DATABASE_URL'],
  });

export type Config = z.infer<typeof envSchema>;
/** The name of every setting the server reads: backend/.env.example lists them all (a test checks it) */
export const SETTING_NAMES: readonly string[] = Object.keys(envSchema.shape);
export type LogLevel = Config['LOG_LEVEL'];

export class ConfigError extends Error {
  override name = 'ConfigError';
}

/** The settings in `env`. Throws ConfigError, listing every setting that is wrong */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  /* An empty value, as in `PORT=`, means "not set", so it gets its default */
  const set = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ''));
  /* On Render the site's own address is in RENDER_EXTERNAL_URL; serving the client, that is the client's origin */
  set.CLIENT_ORIGIN ??= set.RENDER_EXTERNAL_URL;
  const parsed = envSchema.safeParse(set);
  if (!parsed.success)
    throw new ConfigError(
      `The server's settings are wrong (see backend/.env.example):\n${z.prettifyError(parsed.error)}`,
      { cause: parsed.error },
    );
  return parsed.data;
}
