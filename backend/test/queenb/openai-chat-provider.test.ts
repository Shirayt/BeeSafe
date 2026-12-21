/**
 * The OpenAI provider against a mocked fetch: no call leaves this computer, and nothing is paid. The responses are
 * in the shape the Responses API documents (POST /v1/responses, and its { error: { type, code } } errors)
 */
import { describe, expect, test, vi } from 'vitest';
import { safeReason } from '../../src/auth/auth-unavailable-error.ts';
import { buildChatInput } from '../../src/queenb/chat-input.ts';
import type { GameContext } from '../../src/queenb/context/game-context.ts';
import {
  DEFAULT_OPENAI_MODEL,
  OpenAIChatProvider,
  OpenAIError,
  QUOTA_COOLDOWN_MS,
  RATE_LIMIT_COOLDOWN_MS,
} from '../../src/queenb/openai-chat-provider.ts';
import { renderUserTurn } from '../../src/queenb/safety/instructions.ts';

/* A made-up key: never a real one in a test */
const KEY = 'sk-test-not-real-0123456789';
const context: GameContext = { place: 'map', guidesLang: 'he', unit: null, stage: null };
const input = buildChatInput({ message: 'שאלת בדיקה', lang: 'he', place: { kind: 'map' } }, context);

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

const ok = (text = 'רמז קטן', extra: Record<string, unknown> = {}) =>
  json({
    id: 'resp_test',
    object: 'response',
    status: 'completed',
    model: 'gpt-6-luna-2026-11-01',
    output: [
      { type: 'reasoning', id: 'rs_test', summary: [{ type: 'summary_text', text: 'THINKING' }] },
      {
        type: 'message',
        id: 'msg_test',
        role: 'assistant',
        status: 'completed',
        content: [{ type: 'output_text', text, annotations: [] }],
      },
    ],
    usage: {
      input_tokens: 1200,
      input_tokens_details: { cached_tokens: 1024 },
      output_tokens: 60,
      output_tokens_details: { reasoning_tokens: 8 },
      total_tokens: 1260,
    },
    ...extra,
  });

const error = (status: number, code: string | null, type = 'invalid_request_error') =>
  json({ error: { message: `Something about ${KEY} and שאלת בדיקה`, type, code, param: null } }, status);

interface Sent {
  url: string;
  init: RequestInit;
  body: Record<string, unknown>;
}

function openai(
  respond: (url: string, init: RequestInit) => Promise<Response> | Response,
  options: { now?: () => number; model?: string; reasoningEffort?: 'none' | 'low' } = {},
) {
  const sent: Sent[] = [];
  const fetch = vi.fn((url: string | URL | Request, init: RequestInit = {}) => {
    const href = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url;
    sent.push({
      url: href,
      init,
      body: typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {},
    });
    return Promise.resolve(respond(href, init));
  });
  const provider = new OpenAIChatProvider({ apiKey: KEY, fetch, retryDelayMs: 0, now: () => 0, ...options });
  return { fetch, sent, provider };
}

const signal = () => new AbortController().signal;

/** The reason the service would log and show in the trace, which never holds the key */
const reasonOf = (provider: OpenAIChatProvider) =>
  provider.reply(input, signal()).then(
    () => 'replied',
    (thrown: unknown) => {
      expect(String(thrown)).not.toContain(KEY);
      expect(String(thrown)).not.toContain('שאלת');
      return safeReason(thrown);
    },
  );

describe('the request', () => {
  test('is POST /v1/responses, with the key in the Authorization header only', async () => {
    const { sent, provider } = openai(() => ok());
    await provider.reply(input, signal());
    const { url, init, body } = sent[0] ?? { url: '', init: {}, body: {} };
    expect(url).toBe('https://api.openai.com/v1/responses');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('authorization')).toBe(`Bearer ${KEY}`);
    expect(url).not.toContain(KEY);
    expect(JSON.stringify(body)).not.toContain(KEY);
  });

  test('says store: false, so OpenAI keeps no response of the chat', async () => {
    const { sent, provider } = openai(() => ok());
    await provider.reply(input, signal());
    expect(sent[0]?.body.store).toBe(false);
    expect(sent[0]?.body).not.toHaveProperty('previous_response_id');
  });

  test('sends the system instructions apart from the data, and only the optimized prompt as the user input', async () => {
    const { sent, provider } = openai(() => ok());
    await provider.reply(input, signal());
    expect(sent[0]?.body).toMatchObject({
      model: DEFAULT_OPENAI_MODEL,
      instructions: input.system,
      input: [{ role: 'user', content: renderUserTurn(input.prompt) }],
      max_output_tokens: input.maxOutputTokens,
      reasoning: { effort: 'none' },
    });
  });

  test('OPENAI_REASONING_EFFORT is the effort sent; a model before GPT-5 is sent none, which it would refuse', async () => {
    const low = openai(() => ok(), { reasoningEffort: 'low' });
    await low.provider.reply(input, signal());
    expect(low.sent[0]?.body.reasoning).toEqual({ effort: 'low' });
    const older = openai(() => ok(), { model: 'gpt-4.1-mini' });
    await older.provider.reply(input, signal());
    expect(older.sent[0]?.body).not.toHaveProperty('reasoning');
  });

  test('passes the service’s signal on', async () => {
    const { sent, provider } = openai(() => ok());
    const controller = new AbortController();
    await provider.reply(input, controller.signal);
    expect(sent[0]?.init.signal).toBe(controller.signal);
  });

  test('needs a key, and a plain model name', () => {
    expect(() => new OpenAIChatProvider({ apiKey: '' })).toThrow('OPENAI_API_KEY');
    expect(() => new OpenAIChatProvider({ apiKey: KEY, model: 'a/b' })).toThrow('OPENAI_MODEL');
  });
});

describe('the reply', () => {
  test('is the message’s text, never the reasoning, with the tokens OpenAI counted and the model it names', async () => {
    const { provider } = openai(() => ok('  רמז קטן  '));
    expect(await provider.reply(input, signal())).toEqual({
      text: 'רמז קטן',
      model: 'gpt-6-luna-2026-11-01',
      /* output_tokens holds the reasoning: the reply alone is 60 - 8 */
      usage: {
        inputTokens: 1200,
        cachedInputTokens: 1024,
        outputTokens: 52,
        thinkingTokens: 8,
        totalTokens: 1260,
      },
    });
  });

  test('joins the text parts of the message', async () => {
    const { provider } = openai(() =>
      ok('', {
        output: [
          {
            type: 'message',
            role: 'assistant',
            content: [
              { type: 'output_text', text: 'שלום ' },
              { type: 'output_text', text: 'לך' },
            ],
          },
        ],
      }),
    );
    expect((await provider.reply(input, signal())).text).toBe('שלום לך');
  });

  test('without usage it has none, and the total is added up when OpenAI leaves it out', async () => {
    const none = openai(() => ok('א', { usage: undefined }));
    expect(await none.provider.reply(input, signal())).not.toHaveProperty('usage');
    const partial = openai(() => ok('א', { usage: { input_tokens: 10, output_tokens: 5 } }));
    expect((await partial.provider.reply(input, signal())).usage).toEqual({
      inputTokens: 10,
      cachedInputTokens: 0,
      outputTokens: 5,
      thinkingTokens: 0,
      totalTokens: 15,
    });
  });

  test('a model name that is not a plain name is not passed on', async () => {
    const { provider } = openai(() => ok('א', { model: '<b>x</b>' }));
    expect((await provider.reply(input, signal())).model).toBe(DEFAULT_OPENAI_MODEL);
  });
});

describe('no reply: a fixed code, never the key, the message or OpenAI’s words', () => {
  test.each([
    [401, 'invalid_api_key', 'OpenAIError:auth'],
    [403, 'unsupported_country_region_territory', 'OpenAIError:auth'],
    [400, 'unsupported_value', 'OpenAIError:bad_request'],
    [404, 'model_not_found', 'OpenAIError:bad_request'],
    [409, null, 'OpenAIError:http'],
  ])('%i %s: %s', async (status, code, reason) => {
    const { provider } = openai(() => error(status, code));
    expect(await reasonOf(provider)).toBe(reason);
  });

  test('an error body that is not JSON is still a fixed code', async () => {
    const { provider } = openai(() => new Response(`<html>${KEY}</html>`, { status: 401 }));
    expect(await reasonOf(provider)).toBe('OpenAIError:auth');
  });

  test.each([
    [{ status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' } }, 'OpenAIError:max_tokens'],
    [{ status: 'incomplete', incomplete_details: { reason: 'content_filter' } }, 'OpenAIError:blocked'],
    [{ status: 'failed', error: { code: 'server_error', message: KEY } }, 'OpenAIError:failed'],
    [{ status: 'in_progress' }, 'OpenAIError:invalid_response'],
    [{ output: [] }, 'OpenAIError:invalid_response'],
    [{ output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'לא' }] }] }, 'OpenAIError:blocked'],
  ])('a response that is not a reply: %j', async (extra, reason) => {
    const { provider } = openai(() => ok('א', extra));
    expect(await reasonOf(provider)).toBe(reason);
  });

  test('a body that is not JSON', async () => {
    const { provider } = openai(() => new Response('not json', { status: 200 }));
    expect(await reasonOf(provider)).toBe('OpenAIError:invalid_response');
  });

  test('no answer at all is `network`', async () => {
    const { provider } = openai(() => Promise.reject(new TypeError(`fetch failed ${KEY}`)));
    expect(await reasonOf(provider)).toBe('OpenAIError:network');
  });

  test('the service’s timeout is passed on as itself', async () => {
    const controller = new AbortController();
    const { provider } = openai(() => {
      controller.abort(new DOMException('The operation timed out', 'TimeoutError'));
      return Promise.reject(new DOMException('aborted', 'AbortError'));
    });
    await expect(provider.reply(input, controller.signal)).rejects.toMatchObject({ name: 'TimeoutError' });
  });

  test('OpenAIError says only its code', () => {
    expect(new OpenAIError('quota').message).toBe('OpenAI gave no reply: quota');
  });
});

describe('a 429', () => {
  test('for the rate: refuses at once, with no call, for the Retry-After OpenAI gave', async () => {
    let now = 0;
    const { fetch, provider } = openai(
      () => json({ error: { type: 'requests', code: 'rate_limit_exceeded' } }, 429, { 'retry-after': '5' }),
      { now: () => now },
    );
    expect(await reasonOf(provider)).toBe('OpenAIError:rate_limit');
    now = 4_999;
    expect(await reasonOf(provider)).toBe('OpenAIError:cooldown');
    expect(fetch).toHaveBeenCalledTimes(1);
    now = 5_000;
    expect(await reasonOf(provider)).toBe('OpenAIError:rate_limit');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('for the rate, without Retry-After: RATE_LIMIT_COOLDOWN_MS', async () => {
    let now = 0;
    const { fetch, provider } = openai(() => error(429, 'rate_limit_exceeded', 'tokens'), { now: () => now });
    await reasonOf(provider);
    now = RATE_LIMIT_COOLDOWN_MS - 1;
    expect(await reasonOf(provider)).toBe('OpenAIError:cooldown');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('for no credit left: quota, refused for QUOTA_COOLDOWN_MS', async () => {
    let now = 0;
    const { fetch, provider } = openai(() => error(429, 'insufficient_quota', 'insufficient_quota'), {
      now: () => now,
    });
    expect(await reasonOf(provider)).toBe('OpenAIError:quota');
    now = QUOTA_COOLDOWN_MS - 1;
    expect(await reasonOf(provider)).toBe('OpenAIError:cooldown');
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe('OpenAI’s own error is tried once more', () => {
  test('a 500, then a reply: the reply, after two calls', async () => {
    let calls = 0;
    const { fetch, provider } = openai(() => (++calls === 1 ? error(500, null, 'server_error') : ok()));
    expect((await provider.reply(input, signal())).text).toBe('רמז קטן');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('twice: unavailable, after two calls only', async () => {
    const { fetch, provider } = openai(() => error(503, null, 'server_error'));
    expect(await reasonOf(provider)).toBe('OpenAIError:unavailable');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('a 429 never', async () => {
    const { fetch, provider } = openai(() => error(429, 'rate_limit_exceeded'));
    await reasonOf(provider);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
