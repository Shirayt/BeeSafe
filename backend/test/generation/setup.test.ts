// Section 20, B4 of docs/phone-catalog.md: the provider switch. The mock by default; a registered vendor only with its key,
// model and moderator; otherwise generation is off and the rest of the server runs. The key is never logged.
import request from 'supertest';
import { describe, expect, test } from 'vitest';
import { loadConfig } from '../../src/config/env.ts';
import type { ModelTransport } from '../../src/generation/model-provider.ts';
import { MockGenerationProvider } from '../../src/generation/mock-provider.ts';
import { GENERATION_PLUGINS } from '../../src/generation/plugins.ts';
import {
  describeGeneration,
  resolveGeneration,
  type GenerationPlugins,
  type GenerationSettings,
} from '../../src/generation/setup.ts';
import { CLIENT_ORIGIN, errorOf } from '../fixtures/app.ts';
import { testAppV5 } from '../fixtures/app-v5.ts';

const KEY = 'sk-test-0123456789-never-logged';
const COMPLETE: GenerationSettings = {
  GENERATION_PROVIDER: 'acme',
  GENERATION_API_KEY: KEY,
  GENERATION_MODEL: 'acme-large',
  GENERATION_MODERATOR: 'acme-check',
};
const REQUEST = { topic: 'הונאות במשחקי רשת', ageGroup: '10-12', lang: 'he' } as const;
/* What a model that follows the contract answers for REQUEST: the mock's draft, which passes every check */
const DRAFT = await new MockGenerationProvider().complete({
  system: '',
  messages: [],
  attempt: 1,
  request: REQUEST,
});
const TITLE = (JSON.parse(DRAFT) as { title: string }).title;

/** A vendor whose model answers `answer`, and a moderator that refuses the places `refuse` gives */
function acme(answer: () => string, refuse: () => string[] = () => []) {
  const keys: string[] = [];
  const calls: Parameters<ModelTransport>[0][] = [];
  const checked: { model: string; texts: number }[] = [];
  const plugins: GenerationPlugins = {
    transports: {
      acme: (apiKey) => {
        keys.push(apiKey);
        return (call) => {
          calls.push(call);
          return Promise.resolve({
            finish: 'complete',
            text: answer(),
            usage: { inputTokens: 100, outputTokens: 200 },
          });
        };
      },
    },
    moderators: {
      'acme-check': ({ model }) => ({
        check: (texts) => {
          checked.push({ model, texts: texts.length });
          return Promise.resolve(refuse());
        },
      }),
    },
  };
  return { plugins, keys, calls, checked };
}

describe('the settings', () => {
  test('the mock by default; any other name is read as it is, and an unknown one never stops the server', () => {
    expect(loadConfig({}).GENERATION_PROVIDER).toBe('mock');
    expect(loadConfig({ GENERATION_PROVIDER: ' acme ' }).GENERATION_PROVIDER).toBe('acme');
    const odd = loadConfig({ GENERATION_PROVIDER: 'Acme Inc', GENERATION_MODERATOR: 'Some Check' });
    expect(odd).toMatchObject({ GENERATION_PROVIDER: 'Acme Inc', GENERATION_MODERATOR: 'Some Check' });
    expect(resolveGeneration(odd, GENERATION_PLUGINS)).toMatchObject({
      kind: 'off',
      reason: 'unknown_provider',
    });
  });

  test('no vendor is registered yet, so any name but the mock turns generation off', () => {
    expect(GENERATION_PLUGINS.transports).toEqual({});
    expect(resolveGeneration(COMPLETE, GENERATION_PLUGINS)).toMatchObject({
      kind: 'off',
      reason: 'unknown_provider',
    });
  });
});

describe('choosing the provider', () => {
  const { plugins } = acme(() => '{}');

  const without = (name: keyof GenerationSettings): GenerationSettings => ({
    ...COMPLETE,
    [name]: undefined,
  });
  test.each([
    [without('GENERATION_API_KEY'), 'missing_api_key'],
    [{ ...COMPLETE, GENERATION_API_KEY: '  ' }, 'missing_api_key'],
    [without('GENERATION_MODEL'), 'missing_model'],
    [without('GENERATION_MODERATOR'), 'missing_moderator'],
    [{ ...COMPLETE, GENERATION_MODERATOR: 'other' }, 'unknown_moderator'],
    /* A name every object has must not be taken for a registered vendor */
    [{ ...COMPLETE, GENERATION_PROVIDER: 'constructor' }, 'unknown_provider'],
  ] as const)('off when something is missing or unknown (%#): %s', (settings, reason) => {
    expect(resolveGeneration(settings, plugins)).toMatchObject({ kind: 'off', reason });
  });

  test('the model, with its moderator, when everything is there; the key goes to the transport only', () => {
    const vendor = acme(() => '{}');
    const setup = resolveGeneration(COMPLETE, vendor.plugins);
    expect(setup).toMatchObject({
      kind: 'model',
      vendor: 'acme',
      model: 'acme-large',
      moderatorName: 'acme-check',
    });
    expect(vendor.keys).toEqual([KEY]);
    expect(JSON.stringify(setup)).not.toContain(KEY);
    expect(describeGeneration(setup)).not.toContain(KEY);
  });

  test('the mock needs nothing, and reads no key even when one is set', () => {
    const vendor = acme(() => '{}');
    const setup = resolveGeneration({ ...COMPLETE, GENERATION_PROVIDER: 'mock' }, vendor.plugins);
    expect(setup.kind).toBe('mock');
    expect(vendor.keys).toEqual([]);
  });
});

describe('through the API', () => {
  const as = (app: Awaited<ReturnType<typeof testAppV5>>) => ({
    generate: () =>
      request(app.app)
        .post('/api/units/generate')
        .set('Cookie', app.teacherCookie)
        .set('Origin', CLIENT_ORIGIN)
        .send(REQUEST),
    list: () =>
      request(app.app).get('/api/units').set('Cookie', app.teacherCookie).set('Origin', CLIENT_ORIGIN),
  });

  test('off: generation answers 503 with the reason, everything else works, and the log says why without the key', async () => {
    const vendor = acme(() => '{}');
    const app = await testAppV5(
      {},
      { settings: { ...COMPLETE, GENERATION_MODEL: '' }, plugins: vendor.plugins },
    );
    const refused = await as(app).generate().expect(503);
    expect(errorOf(refused)).toMatchObject({
      code: 'generation_unavailable',
      details: { reason: 'missing_model' },
    });
    expect(vendor.calls).toEqual([]);
    await as(app).list().expect(200);
    expect(JSON.stringify(app.lines)).toMatch(/Generation is off \(missing_model\)/);
    expect(JSON.stringify(app.lines)).not.toContain(KEY);
  });

  test('the model: the draft comes from the vendor, passes the moderator, and the key is in no log', async () => {
    const vendor = acme(() => DRAFT);
    const app = await testAppV5({}, { settings: COMPLETE, plugins: vendor.plugins });
    const answered = await as(app).generate().expect(200);
    expect(answered.body).toMatchObject({ draft: { title: TITLE } });
    expect(vendor.calls[0]).toMatchObject({ model: 'acme-large', format: 'json' });
    expect(JSON.stringify(vendor.calls)).not.toContain(KEY);
    expect(vendor.checked).toEqual([{ model: 'acme-large', texts: expect.any(Number) as unknown }]);
    expect(JSON.stringify(app.lines)).toMatch(/Generation: acme, model acme-large, moderator acme-check/);
    expect(JSON.stringify(app.lines)).not.toContain(KEY);
  });

  test('the model: a draft the moderator refuses is never given to the teacher', async () => {
    const vendor = acme(
      () => DRAFT,
      () => ['title'],
    );
    const app = await testAppV5({}, { settings: COMPLETE, plugins: vendor.plugins });
    const failed = await as(app).generate().expect(502);
    expect(errorOf(failed).code).toBe('generation_failed');
    expect(vendor.checked.length).toBeGreaterThan(0);
  });

  test('the mock by default, with no settings at all', async () => {
    const app = await testAppV5();
    await as(app).generate().expect(200);
    expect(JSON.stringify(app.lines)).toMatch(/Generation: the mock provider/);
  });
});
