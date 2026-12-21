import type { Config } from '../config/env.ts';
import type { AuthProvider } from './auth-provider.ts';
import { supabaseAuthProvider } from './supabase-auth-provider.ts';

/** Who checks passwords: the test provider (tests only), or Supabase. Production does not start without Supabase and its key */
export function resolveAuthProvider(
  config: Pick<Config, 'SUPABASE_URL' | 'SUPABASE_PUBLISHABLE_KEY' | 'LOGIN_ID_HMAC_KEY'> &
    Partial<Pick<Config, 'NODE_ENV'>>,
  testProvider?: AuthProvider,
): AuthProvider | null {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, LOGIN_ID_HMAC_KEY } = config;
  if (testProvider && config.NODE_ENV !== 'test')
    throw new Error('Test authentication is restricted to tests');
  const provider =
    testProvider ??
    (SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
      ? supabaseAuthProvider(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
      : null);
  if (config.NODE_ENV === 'production' && (!provider || !LOGIN_ID_HMAC_KEY))
    throw new Error('Production needs SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and LOGIN_ID_HMAC_KEY');
  return provider;
}
