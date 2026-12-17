import { expect, test, vi } from 'vitest';
import { supabaseAuthProvider } from '../../src/auth/supabase-auth-provider.ts';

const create = vi.hoisted(() => vi.fn());
vi.mock('@supabase/supabase-js', () => ({ createClient: create }));

function client(id: string, failedLogout = false) {
  const auth = {
    signInWithPassword: vi
      .fn()
      .mockResolvedValue({ data: { user: { id }, session: { access_token: 'private' } }, error: null }),
    signOut: vi.fn().mockResolvedValue({ error: failedLogout ? new Error('private') : null }),
  };
  create.mockReturnValueOnce({ auth });
  return auth;
}

test('each password check signs out its own temporary Supabase session and returns only the verified ID', async () => {
  const provider = supabaseAuthProvider('https://example.invalid', 'test');
  const a = client('first');
  const b = client('second');
  expect(await Promise.all([provider.verify('a', 'one'), provider.verify('b', 'two')])).toEqual([
    'first',
    'second',
  ]);
  expect(a.signInWithPassword).toHaveBeenCalledWith({ email: 'a', password: 'one' });
  expect(b.signInWithPassword).toHaveBeenCalledWith({ email: 'b', password: 'two' });
  for (const auth of [a, b]) expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  expect(create).toHaveBeenCalledWith('https://example.invalid', 'test', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: expect.any(Function) as unknown },
  });
});
test('failed provider cleanup cannot issue an application session', async () => {
  client('first', true);
  await expect(supabaseAuthProvider('https://example.invalid', 'test').verify('a', 'one')).rejects.toThrow(
    expect.objectContaining({ reason: 'provider_sign_out' }),
  );
});

test('only a wrong alias or password is the user’s mistake; any other failure means login is unavailable', async () => {
  const failWith = (status: number | undefined) =>
    client('first').signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: Object.assign(new Error('private'), { status }),
    });
  const provider = supabaseAuthProvider('https://example.invalid', 'test');
  failWith(400);
  expect(await provider.verify('a', 'one')).toBeNull();
  for (const [status, reason] of [
    [401, 'provider_sign_in_401'],
    [429, 'provider_sign_in_429'],
    [503, 'provider_sign_in_503'],
    [undefined, 'provider_sign_in_no_answer'],
  ] as const) {
    failWith(status);
    await expect(provider.verify('a', 'one')).rejects.toMatchObject({ status: 503, reason });
  }
});
