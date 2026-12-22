/**
 * What the seeds of accounts in Supabase share (seed-demo.ts, seed-showcase.ts): the settings, the check that they
 * are all of the project DEMO_PROJECT_REF names, one transaction, and the users at Supabase Auth. Never with
 * NODE_ENV=production
 */
import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';
import { z } from 'zod';
import { safeReason } from '../src/auth/auth-unavailable-error.ts';
import { serverAuthOptions } from '../src/auth/supabase-auth-provider.ts';
import type { Db } from '../src/repositories/postgres/db.ts';
import { DemoSeedError } from './demo-data.ts';

export interface SeedUser {
  authId: string;
  alias: string;
  password: string;
}
export type EnsureUser = (user: SeedUser) => Promise<void>;

/** Runs `seed` on the project, in one transaction. `prepare` runs before the connection, with the project's name */
export async function seedSupabase<Saved>(
  prepare: (project: string) => Promise<Saved>,
  seed: (db: Db, saved: Saved, key: string, ensureUser: EnsureUser) => Promise<void>,
): Promise<void> {
  const env = z
    .object({
      NODE_ENV: z.enum(['development', 'test']).default('development'),
      DATA_STORE: z.literal('supabase'),
      DEMO_PROJECT_REF: z.string().regex(/^[a-z0-9]+$/),
      DATABASE_URL: z.url(),
      SUPABASE_URL: z.url(),
      SUPABASE_SECRET_KEY: z.string().startsWith('sb_secret_'),
      LOGIN_ID_HMAC_KEY: z.string().regex(/^[a-f0-9]{64}$/),
    })
    .parse(process.env);
  const ref = env.DEMO_PROJECT_REF;
  const database = new URL(env.DATABASE_URL);
  if (
    env.SUPABASE_URL !== 'https://' + ref + '.supabase.co' ||
    !(
      database.hostname === 'db.' + ref + '.supabase.co' ||
      (database.hostname.endsWith('.pooler.supabase.com') && database.username.endsWith('.' + ref))
    )
  )
    throw new DemoSeedError('SUPABASE_URL and DATABASE_URL must both be of the project in DEMO_PROJECT_REF');
  const saved = await prepare(ref);
  const { admin } = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: serverAuthOptions }).auth;
  const sql = postgres(env.DATABASE_URL, { prepare: false, max: 1, onnotice: () => undefined });
  try {
    await sql.begin(async (tx) => {
      await seed(
        {
          async query<Row extends object>(text: string, params: readonly unknown[] = []) {
            return (await tx.unsafe(text, params as postgres.ParameterOrJSON<never>[])) as unknown as Row[];
          },
        },
        saved,
        env.LOGIN_ID_HMAC_KEY,
        async (user) => {
          const existing = await admin.getUserById(user.authId);
          if (existing.error && existing.error.code !== 'user_not_found')
            throw new DemoSeedError(`Supabase did not answer about a user (${safeReason(existing.error)})`);
          const result = existing.data.user
            ? existing
            : await admin.createUser({
                id: user.authId,
                email: user.alias,
                password: user.password,
                email_confirm: true,
              });
          if (result.error || result.data.user.id !== user.authId || result.data.user.email !== user.alias)
            throw new DemoSeedError(`Supabase did not make a user as asked (${safeReason(result.error)})`);
        },
      );
    });
  } finally {
    await sql.end();
  }
}

/** Any other message could quote a setting or a credential, so only its name and code are printed */
export function explainSeedError(error: unknown): string {
  if (error instanceof DemoSeedError) return error.message;
  if (error instanceof z.ZodError)
    return `check these settings in backend/.env: ${error.issues.map(({ path }) => path.join('.')).join(', ')}`;
  return safeReason(error);
}
