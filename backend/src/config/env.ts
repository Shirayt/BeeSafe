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
    LOG_LEVEL: z.enum(LOG_LEVELS).default('info'),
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
  const parsed = envSchema.safeParse(set);
  if (!parsed.success)
    throw new ConfigError(
      `The server's settings are wrong (see backend/.env.example):\n${z.prettifyError(parsed.error)}`,
      { cause: parsed.error },
    );
  return parsed.data;
}
