import { expect, test } from 'vitest';
import { localLoginConfig } from '../../scripts/local-login.ts';

test.each([{ NODE_ENV: 'production' }, { DATA_STORE: 'supabase' }])('refuses a nonlocal runtime', (env) => {
  expect(() => localLoginConfig(env)).toThrow(
    'Local login cannot run in production or with Supabase storage',
  );
});
test('uses loopback and memory storage', () => {
  expect(localLoginConfig({ HOST: '0.0.0.0' })).toMatchObject({ HOST: '127.0.0.1', DATA_STORE: 'memory' });
});
