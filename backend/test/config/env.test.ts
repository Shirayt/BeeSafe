import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
import { describe, expect, test } from 'vitest';
import { ConfigError, SETTING_NAMES, loadConfig } from '../../src/config/env.ts';
import { DEFAULT_DATA_FILE } from '../../src/config/paths.ts';

test('every setting has a default, safe for running on this computer', () => {
  expect(loadConfig({})).toEqual({
    NODE_ENV: 'development',
    HOST: '127.0.0.1',
    PORT: 3000,
    CLIENT_ORIGIN: 'http://localhost:5173',
    DATA_STORE: 'file',
    DATA_FILE: DEFAULT_DATA_FILE,
    TRUST_PROXY_HOPS: 0,
    LOG_LEVEL: 'info',
    GENERATION_PROVIDER: 'mock',

    QUEENB_CHAT_ENABLED: false,
    CLASS_TOPIC_ALERTS: false,
    CLASS_TOPIC_EXACT_COUNTS: false,
    QUEENB_CHAT_PROVIDER: 'fake',
    QUEENB_CHAT_CONTEXT: 'whole',
  });
});

test('CLASS_TOPIC_ALERTS is off unless set to true, and takes only a yes or a no', () => {
  expect(loadConfig({ CLASS_TOPIC_ALERTS: 'true' }).CLASS_TOPIC_ALERTS).toBe(true);
  expect(loadConfig({ CLASS_TOPIC_ALERTS: '' }).CLASS_TOPIC_ALERTS).toBe(false);
  expect(() => loadConfig({ CLASS_TOPIC_ALERTS: 'maybe' })).toThrow(/CLASS_TOPIC_ALERTS/);
});

test('CLASS_TOPIC_EXACT_COUNTS is off unless set to true: counts are rounded down outside the demo', () => {
  expect(loadConfig({ CLASS_TOPIC_EXACT_COUNTS: 'true' }).CLASS_TOPIC_EXACT_COUNTS).toBe(true);
  expect(loadConfig({}).CLASS_TOPIC_EXACT_COUNTS).toBe(false);
});

test('QUEENB_CHAT_PROVIDER is fake unless it says openai or gemini, which need their key; the key is never in the error', () => {
  expect(loadConfig({ QUEENB_CHAT_PROVIDER: '' }).QUEENB_CHAT_PROVIDER).toBe('fake');
  expect(() => loadConfig({ QUEENB_CHAT_PROVIDER: 'another' })).toThrow(/QUEENB_CHAT_PROVIDER/);
  expect(() => loadConfig({ QUEENB_CHAT_PROVIDER: 'openai' })).toThrow(/needs OPENAI_API_KEY/);
  expect(() => loadConfig({ QUEENB_CHAT_PROVIDER: 'gemini' })).toThrow(/needs GEMINI_API_KEY/);
  expect(() => loadConfig({ QUEENB_CHAT_PROVIDER: 'gemini', GEMINI_API_KEY: '' })).toThrow(
    /needs GEMINI_API_KEY/,
  );
  const key = 'test-key-not-real-0123456789';
  expect(loadConfig({ QUEENB_CHAT_PROVIDER: 'gemini', GEMINI_API_KEY: key })).toMatchObject({
    QUEENB_CHAT_PROVIDER: 'gemini',
    GEMINI_API_KEY: key,
  });
  let message = '';
  try {
    loadConfig({ QUEENB_CHAT_PROVIDER: 'gemini', GEMINI_API_KEY: key, GEMINI_MODEL: 'not/a model' });
  } catch (error) {
    message = String(error);
  }
  expect(message).toMatch(/GEMINI_MODEL/);
  expect(message).not.toContain(key);
});

test('OPENAI_API_KEY, OPENAI_MODEL and OPENAI_REASONING_EFFORT, and the key never in an error', () => {
  const key = 'sk-test-not-real-0123456789';
  expect(loadConfig({ QUEENB_CHAT_PROVIDER: 'openai', OPENAI_API_KEY: key })).toMatchObject({
    QUEENB_CHAT_PROVIDER: 'openai',
    OPENAI_API_KEY: key,
  });
  expect(() => loadConfig({ QUEENB_CHAT_PROVIDER: 'openai', OPENAI_API_KEY: '' })).toThrow(
    /needs OPENAI_API_KEY/,
  );
  expect(
    loadConfig({ QUEENB_CHAT_PROVIDER: 'openai', OPENAI_API_KEY: key, OPENAI_REASONING_EFFORT: 'low' })
      .OPENAI_REASONING_EFFORT,
  ).toBe('low');
  for (const wrong of [{ OPENAI_MODEL: 'not/a model' }, { OPENAI_REASONING_EFFORT: 'max' }]) {
    let message = '';
    try {
      loadConfig({ QUEENB_CHAT_PROVIDER: 'openai', OPENAI_API_KEY: key, ...wrong });
    } catch (error) {
      message = String(error);
    }
    expect(message).toMatch(/OPENAI_/);
    expect(message).not.toContain(key);
  }
});

test('QUEENB_CHAT_ENABLED is off unless set to true, and takes only a yes or a no', () => {
  expect(loadConfig({ QUEENB_CHAT_ENABLED: 'true' }).QUEENB_CHAT_ENABLED).toBe(true);
  expect(loadConfig({ QUEENB_CHAT_ENABLED: 'false' }).QUEENB_CHAT_ENABLED).toBe(false);
  expect(loadConfig({ QUEENB_CHAT_ENABLED: '' }).QUEENB_CHAT_ENABLED).toBe(false);
  expect(() => loadConfig({ QUEENB_CHAT_ENABLED: 'maybe' })).toThrow(/QUEENB_CHAT_ENABLED/);
});

test('reads the settings from the environment, as text', () => {
  expect(
    loadConfig({
      NODE_ENV: 'production',
      PORT: '8080',
      CLIENT_ORIGIN: 'https://beesafe.example',
      DATA_STORE: 'supabase',
      DATABASE_URL: 'postgres://db.example/beesafe',
      DATA_FILE: 'data/other.json',
      LOG_LEVEL: 'warn',
    }),
  ).toMatchObject({
    NODE_ENV: 'production',
    PORT: 8080,
    CLIENT_ORIGIN: 'https://beesafe.example',
    DATA_STORE: 'supabase',
    DATABASE_URL: 'postgres://db.example/beesafe',
    DATA_FILE: resolve('data/other.json'),
    LOG_LEVEL: 'warn',
  });
});

test('an empty setting, as in "PORT=", gets its default', () => {
  expect(loadConfig({ PORT: '', DATA_STORE: '' })).toMatchObject({ PORT: 3000, DATA_STORE: 'file' });
});

test('wrong settings stop the server, with every one of them named', () => {
  const load = () => loadConfig({ PORT: 'eighty', DATA_STORE: 'cloud', CLIENT_ORIGIN: 'not a url' });
  expect(load).toThrow(ConfigError);
  expect(load).toThrow(/PORT[\s\S]*CLIENT_ORIGIN[\s\S]*DATA_STORE/);
  expect(() => loadConfig({ PORT: '70000' })).toThrow(/PORT/);
});

test('CLIENT_ORIGIN is kept as an origin, as browsers send it, and must be http or https', () => {
  expect(loadConfig({ CLIENT_ORIGIN: 'http://localhost:5173/' }).CLIENT_ORIGIN).toBe('http://localhost:5173');
  expect(loadConfig({ CLIENT_ORIGIN: 'https://beesafe.example/app' }).CLIENT_ORIGIN).toBe(
    'https://beesafe.example',
  );
  expect(() => loadConfig({ CLIENT_ORIGIN: 'ftp://beesafe.example' })).toThrow(/CLIENT_ORIGIN/);
});

test('CLIENT_DIR, the built client, is unset by default and read as a full path', () => {
  expect(loadConfig({}).CLIENT_DIR).toBeUndefined();
  expect(loadConfig({ CLIENT_DIR: '../frontend/dist' }).CLIENT_DIR).toBe(resolve('../frontend/dist'));
});

test("on Render, the site's own address is the client's origin, unless CLIENT_ORIGIN says otherwise", () => {
  const render = { RENDER_EXTERNAL_URL: 'https://beesafe.onrender.com' };
  expect(loadConfig(render).CLIENT_ORIGIN).toBe('https://beesafe.onrender.com');
  expect(loadConfig({ ...render, CLIENT_ORIGIN: 'https://beesafe.example' }).CLIENT_ORIGIN).toBe(
    'https://beesafe.example',
  );
});

test('QUEENB_CHAT_CONTEXT is whole unless it says classified', () => {
  expect(loadConfig({}).QUEENB_CHAT_CONTEXT).toBe('whole');
  expect(loadConfig({ QUEENB_CHAT_CONTEXT: 'classified' }).QUEENB_CHAT_CONTEXT).toBe('classified');
  expect(() => loadConfig({ QUEENB_CHAT_CONTEXT: 'all' })).toThrow(/QUEENB_CHAT_CONTEXT/);
});

describe('backend/.env.example', () => {
  const text = readFileSync(new URL('../../.env.example', import.meta.url), 'utf8');
  /* Every name written as a setting, set or left in a comment */
  const listed = new Set(
    [...text.matchAll(/^#? ?([A-Z][A-Z0-9_]*)=/gm)].flatMap(([, name]) => (name ? [name] : [])),
  );
  /* Read by scripts (db:seed:demo, auth:check), never by the server */
  const SCRIPT_SETTINGS = ['SUPABASE_SECRET_KEY', 'DEMO_PROJECT_REF'];

  test('lists every setting the server reads', () => {
    expect(SETTING_NAMES.filter((name) => !listed.has(name))).toEqual([]);
  });
  test('lists nothing the server or its scripts do not read', () => {
    const known = new Set([...SETTING_NAMES, ...SCRIPT_SETTINGS]);
    expect([...listed].filter((name) => !known.has(name))).toEqual([]);
  });
  test('copied as it is, it starts the server', () => {
    expect(() => loadConfig(parseEnv(text))).not.toThrow();
  });
});
