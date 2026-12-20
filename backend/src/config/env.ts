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
    /* The version 5 demo (docs/phone-catalog.md, step 9d): the server starts in this mode or in the live one, never both.
       Its units are the four ready-made version 5 documents and what teachers create, kept in memory only */
    UNITS_V5_DEMO: z.stringbool().default(false),
    /* The version 5 server (section 20 of docs/phone-catalog.md): whole version 5 units, kept in Postgres. Run the
       conversion (backend/scripts/convert-units-v5.ts) first, and build the client for version 5 (VITE_UNITS_V5_DEMO=1) */
    UNITS_V5: z.stringbool().default(false),
    /* Who writes AI drafts (section 20, B4): `mock`, or a vendor registered in generation/plugins.ts. A vendor needs the
       three below too; with any missing, generation is off and the rest of the server runs. The key only in backend/.env
       or the host's secret settings, never in git. Names are not checked here: an unknown one turns generation off
       (generation/setup.ts), and never stops the server */
    GENERATION_PROVIDER: z.string().trim().min(1).default('mock'),
    GENERATION_MODEL: z.string().min(1).optional(),
    GENERATION_API_KEY: z.string().min(1).optional(),
    GENERATION_MODERATOR: z.string().trim().min(1).optional(),
  })
  .refine((env) => !env.UNITS_V5_DEMO || env.NODE_ENV !== 'production', {
    error: 'UNITS_V5_DEMO is a demo: it cannot run with NODE_ENV=production',
    path: ['UNITS_V5_DEMO'],
  })
  .refine((env) => !env.UNITS_V5_DEMO || env.DATA_STORE !== 'supabase', {
    error: 'UNITS_V5_DEMO keeps its data in memory only: it cannot use DATA_STORE=supabase',
    path: ['UNITS_V5_DEMO'],
  })
  .refine((env) => !(env.UNITS_V5 && env.UNITS_V5_DEMO), {
    error: 'UNITS_V5 and UNITS_V5_DEMO are two modes: start one of them',
    path: ['UNITS_V5'],
  })
  .refine((env) => !env.UNITS_V5 || env.DATA_STORE === 'supabase', {
    error: 'UNITS_V5 keeps its data in Postgres: it needs DATA_STORE=supabase',
    path: ['UNITS_V5'],
  })
  .refine((env) => env.DATA_STORE !== 'supabase' || env.DATABASE_URL !== undefined, {
    error: 'DATA_STORE=supabase needs DATABASE_URL, the connection string from Supabase',
    path: ['DATABASE_URL'],
  });

export type Config = z.infer<typeof envSchema>;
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
