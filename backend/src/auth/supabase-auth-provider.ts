import { createClient } from '@supabase/supabase-js';
import type { AuthProvider } from './auth-provider.ts';
import { AuthUnavailableError } from './auth-unavailable-error.ts';

/** On a server nothing is kept between calls: each session belongs to a different person */
export const serverAuthOptions = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
};

const TIMEOUT_MS = 10_000;

/* A login must not wait forever when Supabase does not answer */
const fetchWithTimeout: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });

export function supabaseAuthProvider(url: string, publishableKey: string): AuthProvider {
  return {
    async verify(email, password) {
      /* A client of its own for each login, so logins at the same time cannot sign each other out */
      const client = createClient(url, publishableKey, {
        auth: serverAuthOptions,
        global: { fetch: fetchWithTimeout },
      });
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) {
        /* 400 is a wrong alias or password. Anything else (a wrong key, too many requests, no answer) is not the
           user's mistake, and must not be shown as one */
        if (error.status === 400) return null;
        throw new AuthUnavailableError(`provider_sign_in_${String(error.status ?? 'no_answer')}`);
      }
      const { error: signOutError } = await client.auth.signOut({ scope: 'local' });
      if (signOutError) throw new AuthUnavailableError('provider_sign_out');
      return data.user.id;
    },
  };
}
