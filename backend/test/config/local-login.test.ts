import { expect, test } from 'vitest';
import { generationSettingsOf, localLoginConfig } from '../../scripts/local-login.ts';

test.each([{ NODE_ENV: 'production' }, { DATA_STORE: 'supabase' }])('refuses a nonlocal runtime', (env) => {
  expect(() => localLoginConfig(env)).toThrow(
    'Local login cannot run in production or with Supabase storage',
  );
});
test('uses loopback and memory storage', () => {
  expect(localLoginConfig({ HOST: '0.0.0.0' })).toMatchObject({ HOST: '127.0.0.1', DATA_STORE: 'memory' });
});

test('defaults to mock generation and forwards explicit local generation settings', () => {
  expect(localLoginConfig({}).GENERATION_PROVIDER).toBe('mock');
  const settings = {
    GENERATION_PROVIDER: 'example-provider',
    GENERATION_MODEL: 'example-model',
    GENERATION_API_KEY: 'test-key',
    GENERATION_MODERATOR: 'example-moderator',
    GENERATION_REASONING_EFFORT: 'low',
  };

  expect(localLoginConfig(settings)).toMatchObject(settings);
});

test('takes only the generation settings from a .env file, never the database or Supabase ones', () => {
  const settings = generationSettingsOf(
    [
      'NODE_ENV=production',
      'DATA_STORE=supabase',
      'DATABASE_URL=postgres://example.invalid/db',
      'GENERATION_PROVIDER=openai',
      'GENERATION_MODEL="example-model"',
      '# GENERATION_API_KEY=commented-out',
    ].join('\n'),
  );
  expect(settings).toEqual({ GENERATION_PROVIDER: 'openai', GENERATION_MODEL: 'example-model' });
  expect(localLoginConfig(settings)).toMatchObject({ DATA_STORE: 'memory', GENERATION_PROVIDER: 'openai' });
});
