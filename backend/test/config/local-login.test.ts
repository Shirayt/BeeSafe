import { expect, test } from 'vitest';
import { localLoginConfig } from '../../scripts/local-login.ts';

test.each([{ NODE_ENV: 'production' }, { DATA_STORE: 'supabase' }])('refuses a nonlocal runtime', (env) => {
  expect(() => localLoginConfig(env)).toThrow(
    'Local login cannot run in production or with Supabase storage',
  );
});
test('refuses the version 5 server, which needs Postgres, instead of starting the live units', () => {
  expect(() => localLoginConfig({ UNITS_V5: 'true' })).toThrow(/UNITS_V5 keeps its data in Postgres/);
  expect(localLoginConfig({ UNITS_V5: 'false' })).toMatchObject({ UNITS_V5: false });
  expect(localLoginConfig({ UNITS_V5_DEMO: 'true' })).toMatchObject({ UNITS_V5_DEMO: true, UNITS_V5: false });
});
test('uses loopback and memory storage', () => {
  expect(localLoginConfig({ HOST: '0.0.0.0' })).toMatchObject({ HOST: '127.0.0.1', DATA_STORE: 'memory' });
});
