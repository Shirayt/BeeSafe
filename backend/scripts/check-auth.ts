/**
 * Phase 0 of docs/plan.md: does login by ID number work with Supabase Auth? `npm run auth:check`.
 *
 * Makes one fictional account in the Supabase project of backend/.env, logs in to it as the server will, and deletes
 * it at the end, also when a step fails. The app's own tables are not touched: the lookup from ID number to account
 * is kept in memory here. No ID number, password, key or token is printed.
 */
import { createHmac, randomBytes } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';
import { z } from 'zod';

const env = z
  .object({
    SUPABASE_URL: z.url({ protocol: /^https$/ }),
    SUPABASE_PUBLISHABLE_KEY: z.string().startsWith('sb_publishable_'),
    SUPABASE_SECRET_KEY: z.string().startsWith('sb_secret_'),
    LOGIN_ID_HMAC_KEY: z.string().regex(/^[0-9a-f]{64}$/),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  })
  .parse(process.env);

/* Nothing is kept between calls: on a server, each session belongs to a different person */
const auth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };
const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth });
const newClient = () => createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, { auth });

const digestOf = (idNumber: string) =>
  createHmac('sha256', Buffer.from(env.LOGIN_ID_HMAC_KEY, 'hex')).update(idNumber.trim()).digest('hex');

let failures = 0;
function report(what: string, ok: boolean, detail = '') {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}${detail ? ` (${detail})` : ''}`);
}

async function checkDatabase() {
  const sql = postgres(env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15 });
  try {
    await sql`select 1`;
    report('the database answers', true);
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? String(error.code) : 'unknown error';
    report('the database answers', false, code);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

async function checkSignupClosed() {
  const response = await fetch(new URL('/auth/v1/settings', env.SUPABASE_URL), {
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY },
  });
  const { disable_signup: closed } = z.object({ disable_signup: z.boolean() }).parse(await response.json());
  /* A setting to change in the dashboard, not a failure of the login itself */
  console.log(
    `${closed ? 'PASS' : 'TODO'}  public signup is ${closed ? 'closed' : 'still open in Supabase'}`,
  );
}

async function checkLogin() {
  /* Made up, with leading zeros, which must survive */
  const idNumber = '000000018';
  const password = randomBytes(18).toString('base64url');
  const alias = `phase0_${randomBytes(8).toString('hex')}@auth.beesafe.example`;

  const created = await admin.auth.admin.createUser({ email: alias, password, email_confirm: true });
  if (created.error) {
    report('a fictional account is created', false, created.error.code ?? created.error.message);
    return;
  }
  const userId = created.data.user.id;
  report('a fictional account is created', true);

  try {
    const identities = new Map([[digestOf(idNumber), { alias, userId }]]);
    const found = identities.get(digestOf(` ${idNumber} `));
    report('the ID number leads to the account', found?.userId === userId);
    report('another ID number leads to no account', !identities.has(digestOf('000000026')));
    if (!found) return;

    const wrong = await newClient().auth.signInWithPassword({ email: found.alias, password: `${password}x` });
    report(
      'a wrong password is refused',
      wrong.error?.code === 'invalid_credentials' && !wrong.data.session,
      wrong.error?.code,
    );

    const client = newClient();
    const login = await client.auth.signInWithPassword({ email: found.alias, password });
    report('the right password logs in', !login.error, login.error?.code);
    if (login.error) return;
    report('the account is the expected one', login.data.user.id === found.userId);

    const renewed = await client.auth.refreshSession({ refresh_token: login.data.session.refresh_token });
    report('the session is renewed', !renewed.error && renewed.data.user?.id === userId, renewed.error?.code);
    const session = renewed.data.session;
    if (!session) return;

    const logout = await client.auth.signOut({ scope: 'local' });
    report('logout succeeds', !logout.error, logout.error?.code);
    const after = await newClient().auth.refreshSession({ refresh_token: session.refresh_token });
    report('the session cannot be renewed after logout', Boolean(after.error), after.error?.code);
    const reused = await newClient().auth.getUser(session.access_token);
    report('the access token is refused after logout', Boolean(reused.error), reused.error?.code);
  } finally {
    const removed = await admin.auth.admin.deleteUser(userId);
    const gone = await admin.auth.admin.getUserById(userId);
    const deleted = !removed.error && gone.error?.code === 'user_not_found';
    report('the fictional account is deleted', deleted, deleted ? '' : `delete it by hand: ${alias}`);
  }
}

await checkDatabase();
await checkSignupClosed();
await checkLogin();
console.log(failures === 0 ? '\nAll checks passed' : `\n${String(failures)} failed`);
process.exitCode = failures === 0 ? 0 : 1;
