import { expect, test } from 'vitest';
import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { chatEnvOf, generationSettingsOf, localLoginConfig, readChatEnv } from '../../scripts/local-login.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';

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
      'OPENAI_API_KEY=shared-key',
      'OPENAI_MODEL=chat-model',
    ].join('\n'),
  );
  /* The OpenAI key is shared with generation; the chat's own settings stay out */
  expect(settings).toEqual({
    GENERATION_PROVIDER: 'openai',
    GENERATION_MODEL: 'example-model',
    OPENAI_API_KEY: 'shared-key',
  });
  expect(localLoginConfig(settings)).toMatchObject({
    DATA_STORE: 'memory',
    GENERATION_PROVIDER: 'openai',
    OPENAI_API_KEY: 'shared-key',
    QUEENB_CHAT_ENABLED: false,
  });
});

test('the chat is off unless asked for with --chat, and then on with the fake provider', () => {
  expect(localLoginConfig({}).QUEENB_CHAT_ENABLED).toBe(false);
  expect(localLoginConfig({ QUEENB_CHAT_ENABLED: 'true' }).QUEENB_CHAT_ENABLED).toBe(false);
  expect(localLoginConfig({}, { chat: true }).QUEENB_CHAT_ENABLED).toBe(true);
});

test('only --alerts turns on the class topics, and with them exact counts for the demo', () => {
  expect(localLoginConfig({})).toMatchObject({ CLASS_TOPIC_ALERTS: false, CLASS_TOPIC_EXACT_COUNTS: false });
  expect(localLoginConfig({ CLASS_TOPIC_EXACT_COUNTS: 'true' }).CLASS_TOPIC_EXACT_COUNTS).toBe(false);
  expect(localLoginConfig({}, { alerts: true })).toMatchObject({
    CLASS_TOPIC_ALERTS: true,
    CLASS_TOPIC_EXACT_COUNTS: true,
  });
});

const KEY = 'test-key-not-real-0123456789';

test('--chat takes the provider from the environment; without it the provider is the fake one', () => {
  const env = { QUEENB_CHAT_PROVIDER: 'gemini', GEMINI_API_KEY: KEY, GEMINI_MODEL: 'gemini-test' };
  expect(localLoginConfig(env, { chat: true })).toMatchObject({ ...env, QUEENB_CHAT_ENABLED: true });
  expect(localLoginConfig(env)).toMatchObject({ QUEENB_CHAT_PROVIDER: 'fake', QUEENB_CHAT_ENABLED: false });
  expect(localLoginConfig(env)).not.toHaveProperty('GEMINI_API_KEY');
  expect(localLoginConfig({}, { chat: true }).QUEENB_CHAT_PROVIDER).toBe('fake');
});

test('only the chat’s provider settings are taken from an env file, never its store or its secrets', () => {
  const text = [
    'DATA_STORE=supabase',
    'DATABASE_URL=postgres://user:secret@example.invalid/db',
    'NODE_ENV=production',
    'QUEENB_CHAT_PROVIDER=gemini',
    `GEMINI_API_KEY=${KEY}`,
    'GEMINI_MODEL=',
  ].join('\n');
  expect(chatEnvOf(text)).toEqual({ QUEENB_CHAT_PROVIDER: 'gemini', GEMINI_API_KEY: KEY });
  expect(() => localLoginConfig(chatEnvOf(text), { chat: true })).not.toThrow();
});

test('--chat takes the OpenAI settings too, and an env file gives only them of its secrets', () => {
  const env = {
    QUEENB_CHAT_PROVIDER: 'openai',
    OPENAI_API_KEY: KEY,
    OPENAI_MODEL: 'gpt-test',
    OPENAI_REASONING_EFFORT: 'low',
  };
  expect(localLoginConfig(env, { chat: true })).toMatchObject({ ...env, QUEENB_CHAT_ENABLED: true });
  expect(localLoginConfig(env)).not.toHaveProperty('OPENAI_API_KEY');
  /* OpenAI generation shares the key, so it takes it without --chat; the chat stays off */
  expect(localLoginConfig({ ...env, GENERATION_PROVIDER: 'openai' })).toMatchObject({
    OPENAI_API_KEY: KEY,
    QUEENB_CHAT_ENABLED: false,
  });
  const text = [
    'DATABASE_URL=postgres://user:secret@example.invalid/db',
    'QUEENB_CHAT_PROVIDER=openai',
    `OPENAI_API_KEY=${KEY}`,
  ].join('\n');
  expect(chatEnvOf(text)).toEqual({ QUEENB_CHAT_PROVIDER: 'openai', OPENAI_API_KEY: KEY });
});

test('no env file is no settings', async () => {
  const folder = await temporaryFolder();
  expect(readChatEnv(join(folder, 'missing.env'))).toEqual({});
  await writeFile(join(folder, '.env'), 'GEMINI_MODEL=gemini-test\r\nLOG_LEVEL=debug\r\n');
  expect(readChatEnv(join(folder, '.env'))).toEqual({ GEMINI_MODEL: 'gemini-test' });
});
