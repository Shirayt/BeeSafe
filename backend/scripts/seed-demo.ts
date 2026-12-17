/**
 * Makes the demo accounts and their class in Supabase: `npm run db:seed:demo`. Safe to run again. It runs only on the
 * project DEMO_PROJECT_REF names, so it cannot reach another one by mistake, and never with NODE_ENV=production.
 * The ID numbers and passwords go to backend/data/demo-credentials.json (not in git), and are not printed.
 */
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';
import { z } from 'zod';
import { safeReason } from '../src/auth/auth-unavailable-error.ts';
import { serverAuthOptions } from '../src/auth/supabase-auth-provider.ts';
import { demoCredentials, DemoSeedError, seedDemo } from './demo-data.ts';

async function main() {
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
  const file = fileURLToPath(new URL('../data/demo-credentials.json', import.meta.url));
  const saved = await demoCredentials(file, ref);
  const { admin } = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: serverAuthOptions }).auth;
  const sql = postgres(env.DATABASE_URL, { prepare: false, max: 1, onnotice: () => undefined });
  try {
    await sql.begin(async (tx) => {
      await seedDemo(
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
  console.log('Demo ready. Credentials are in backend/data/demo-credentials.json.');
}

/* Any other message could quote a setting or a credential, so only its name and code are printed */
function explain(error: unknown): string {
  if (error instanceof DemoSeedError) return error.message;
  if (error instanceof z.ZodError)
    return `check these settings in backend/.env: ${error.issues.map(({ path }) => path.join('.')).join(', ')}`;
  return safeReason(error);
}

try {
  await main();
} catch (error) {
  console.error(
    `The demo was not written: ${explain(error)}\nKeep the credentials file, and run again after the fix.`,
  );
  process.exitCode = 1;
}
