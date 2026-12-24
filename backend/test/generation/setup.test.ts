// Section 20, B4 of docs/phone-catalog.md: the provider switch. The mock by default; a registered vendor only with its key,
// model and moderator; otherwise generation is off and the rest of the server runs. The key is never logged.
import request from 'supertest';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { loadConfig } from '../../src/config/env.ts';
import type { ModelTransport } from '../../src/generation/model-provider.ts';
import { MockGenerationProvider } from '../../src/generation/mock-provider.ts';
import { openAITransport } from '../../src/generation/openai.ts';
import { GENERATION_PLUGINS } from '../../src/generation/plugins.ts';
import { systemPrompt } from '../../src/generation/prompt.ts';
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
const OPENAI = {
  ...COMPLETE,
  GENERATION_PROVIDER: 'openai',
  GENERATION_MODEL: 'gpt-6.1-terra',
  GENERATION_MODERATOR: 'openai-omni',
};

afterEach(() => vi.restoreAllMocks());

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

  test('OpenAI is available only with its key, model and moderator', () => {
    expect(resolveGeneration(OPENAI, GENERATION_PLUGINS)).toMatchObject({ kind: 'model', vendor: 'openai' });
    expect(resolveGeneration({ ...OPENAI, GENERATION_API_KEY: undefined }, GENERATION_PLUGINS)).toMatchObject(
      {
        kind: 'off',
        reason: 'missing_api_key',
      },
    );
  });

  describe('the key OpenAI shares with the chat', () => {
    /* OpenAI's transport, recording the key it is given */
    const keys: string[] = [];
    const plugins: GenerationPlugins = {
      transports: {
        openai: (apiKey) => {
          keys.push(apiKey);
          return openAITransport(apiKey);
        },
      },
      moderators: GENERATION_PLUGINS.moderators,
    };
    const shared = { ...OPENAI, GENERATION_API_KEY: undefined, OPENAI_API_KEY: 'sk-shared' };
    afterEach(() => {
      keys.length = 0;
    });

    test('without GENERATION_API_KEY, OpenAI uses OPENAI_API_KEY', () => {
      expect(resolveGeneration(shared, plugins)).toMatchObject({ kind: 'model', vendor: 'openai' });
      expect(keys).toEqual(['sk-shared']);
    });
    test('GENERATION_API_KEY, when set, is used instead', () => {
      resolveGeneration({ ...shared, GENERATION_API_KEY: 'sk-generation' }, plugins);
      expect(keys).toEqual(['sk-generation']);
    });
    test('a blank GENERATION_API_KEY counts as not set', () => {
      resolveGeneration({ ...shared, GENERATION_API_KEY: '  ' }, plugins);
      expect(keys).toEqual(['sk-shared']);
    });
    test('another vendor never takes the OpenAI key', () => {
      expect(
        resolveGeneration(
          { ...COMPLETE, GENERATION_API_KEY: undefined, OPENAI_API_KEY: 'sk-shared' },
          acme(() => '{}').plugins,
        ),
      ).toMatchObject({ kind: 'off', reason: 'missing_api_key' });
    });
    test('the server passes the chat key on to generation', () => {
      const config = loadConfig({ ...shared, OPENAI_API_KEY: 'sk-shared' });
      expect(resolveGeneration(config, plugins)).toMatchObject({ kind: 'model' });
      expect(keys).toEqual(['sk-shared']);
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

  test('a reasoning effort typo disables generation while the server still starts', async () => {
    const fetchOpenAI = vi.spyOn(globalThis, 'fetch');
    const settings = loadConfig({ ...OPENAI, GENERATION_REASONING_EFFORT: 'Low' });
    const app = await testAppV5({}, { settings });

    await request(app.app).get('/api/health').expect(200);
    await as(app).list().expect(200);
    const response = await as(app).generate().expect(503);
    expect(errorOf(response)).toMatchObject({
      code: 'generation_unavailable',
      details: { reason: 'invalid_reasoning_effort' },
    });
    expect(fetchOpenAI).not.toHaveBeenCalled();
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

  test.each(['accepted', 'flagged', 'incomplete review', 'refused', 'truncated', 'content filter'] as const)(
    'OpenAI %s draft through the production registry',
    async (outcome) => {
      const settings =
        outcome === 'accepted'
          ? { ...OPENAI, GENERATION_MODEL: 'another-model', GENERATION_REASONING_EFFORT: 'medium' as const }
          : OPENAI;
      const fetchOpenAI = vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
        expect(init?.headers).toMatchObject({ Authorization: `Bearer ${KEY}` });
        expect(init?.signal).toBeInstanceOf(AbortSignal);
        if (typeof init?.body !== 'string') throw new Error('Expected a JSON request body');
        const body = JSON.parse(init.body) as Record<string, unknown>;
        if (url === 'https://api.openai.com/v1/responses') {
          expect(body).toMatchObject({
            model: settings.GENERATION_MODEL,
            input: [
              { role: 'system', content: systemPrompt(REQUEST.lang) },
              {
                role: 'user',
                content: expect.stringContaining(`<topic>\n${REQUEST.topic}\n</topic>`) as unknown,
              },
            ],
            text: { format: { type: 'json_object' } },
            reasoning: { effort: outcome === 'accepted' ? 'medium' : 'low' },
            max_output_tokens: expect.any(Number) as unknown,
            store: false,
          });
          return Promise.resolve(
            Response.json({
              status: outcome === 'truncated' || outcome === 'content filter' ? 'incomplete' : 'completed',
              incomplete_details: {
                reason: outcome === 'content filter' ? 'content_filter' : 'max_output_tokens',
              },
              output: [
                { type: 'reasoning' },
                {
                  type: 'message',
                  content: [
                    outcome === 'refused' ? { type: 'refusal' } : { type: 'output_text', text: DRAFT },
                  ],
                },
              ],
              usage: { input_tokens: 100, output_tokens: 200 },
            }),
          );
        }
        expect(url).toBe('https://api.openai.com/v1/moderations');
        expect(body.model).toBe('omni-moderation-latest');
        const input = body.input as string[];
        expect(input).toHaveLength(5);
        expect(input[0]).toContain(TITLE);
        const results = input.map((_text, index) => ({ flagged: outcome === 'flagged' && index === 2 }));
        return Promise.resolve(
          Response.json({ results: outcome === 'incomplete review' ? results.slice(1) : results }),
        );
      });

      const app = await testAppV5({ maxAttempts: 1 }, { settings });
      if (outcome === 'accepted') {
        const response = await as(app).generate().expect(200);
        expect(response.body).toMatchObject({
          draft: { title: TITLE },
          provider: 'openai',
          usage: { inputTokens: 100, outputTokens: 200, estimated: false },
        });
      } else {
        const response = await as(app).generate().expect(502);
        expect(response.body).not.toHaveProperty('draft');
        if (outcome === 'truncated')
          expect(errorOf(response)).toMatchObject({ details: { reason: 'truncated', truncatedAttempts: 1 } });
        if (outcome === 'content filter')
          expect(errorOf(response)).toMatchObject({ details: { reason: 'provider' } });
      }
      expect(fetchOpenAI).toHaveBeenCalledTimes(
        outcome === 'refused' || outcome === 'truncated' || outcome === 'content filter' ? 1 : 2,
      );
      expect(JSON.stringify(app.lines)).not.toContain(KEY);
    },
  );

  test.each([
    { status: 401, calls: 1 },
    { status: 403, calls: 1 },
    { status: 404, calls: 1 },
    { status: 429, calls: 1 },
    { status: 429, calls: 2 },
  ])('stops on OpenAI HTTP $status after $calls vendor calls', async ({ status, calls }) => {
    const fetchOpenAI = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => Promise.resolve(Response.json({ error: { message: KEY } }, { status })));
    if (calls === 2) {
      fetchOpenAI.mockResolvedValueOnce(
        Response.json({
          status: 'completed',
          output: [{ type: 'message', content: [{ type: 'output_text', text: DRAFT }] }],
        }),
      );
    }
    const app = await testAppV5({}, { settings: OPENAI });
    const response = await as(app).generate().expect(502);
    expect(errorOf(response)).toMatchObject({
      code: 'generation_failed',
      details: { reason: 'provider', attempts: 1, providerStatus: status },
    });
    expect(fetchOpenAI).toHaveBeenCalledTimes(calls);
    expect(JSON.stringify(response.body)).not.toContain(KEY);
    expect(JSON.stringify(app.lines)).not.toContain(KEY);
    expect(app.lines).toContainEqual(expect.objectContaining({ provider: 'openai', providerStatus: status }));
  });
});
