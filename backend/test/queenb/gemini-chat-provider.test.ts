/**
 * The Gemini provider against a mocked fetch: no call leaves this computer. The responses are in the shape the
 * Gemini API documents (generateContent, google.rpc.Status errors)
 */
import { describe, expect, test, vi } from 'vitest';
import { safeReason } from '../../src/auth/auth-unavailable-error.ts';
import { buildChatInput } from '../../src/queenb/chat-input.ts';
import type { GameContext } from '../../src/queenb/context/game-context.ts';
import {
  DEFAULT_GEMINI_MODEL,
  GeminiChatProvider,
  GeminiError,
  QUOTA_COOLDOWN_MS,
} from '../../src/queenb/gemini-chat-provider.ts';
import { renderUserTurn } from '../../src/queenb/safety/instructions.ts';

/* A made-up key: never a real one in a test */
const KEY = 'test-key-not-real-0123456789';
const context: GameContext = { place: 'map', guidesLang: 'he', unit: null, stage: null };
const input = buildChatInput({ message: 'שאלת בדיקה', lang: 'he', place: { kind: 'map' } }, context);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const ok = (text = 'רמז קטן', extra: Record<string, unknown> = {}) =>
  json({
    candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP' }],
    usageMetadata: {
      promptTokenCount: 120,
      candidatesTokenCount: 18,
      thoughtsTokenCount: 4,
      totalTokenCount: 142,
    },
    modelVersion: 'gemini-3.5-flash-lite',
    ...extra,
  });

/** What the provider sent: the URL, the request, and its body as text */
interface Sent {
  url: string;
  init: RequestInit;
  body: string;
}

function mockFetch(respond: (url: string, init: RequestInit) => Promise<Response> | Response) {
  const sent: Sent[] = [];
  const fetch = vi.fn((url: string | URL | Request, init: RequestInit = {}) => {
    const href = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url;
    sent.push({ url: href, init, body: typeof init.body === 'string' ? init.body : '' });
    return Promise.resolve(respond(href, init));
  });
  return { fetch, sent };
}

function gemini(respond: (url: string, init: RequestInit) => Promise<Response> | Response, now = () => 0) {
  const { fetch, sent } = mockFetch(respond);
  return { fetch, sent, provider: new GeminiChatProvider({ apiKey: KEY, fetch, now, retryDelayMs: 0 }) };
}

const signal = () => new AbortController().signal;

/** The reason the service would log and show in the trace */
const reasonOf = (provider: GeminiChatProvider) =>
  provider.reply(input, signal()).then(
    () => 'replied',
    (error: unknown) => {
      expect(String(error)).not.toContain(KEY);
      return safeReason(error);
    },
  );

describe('the request', () => {
  test('is the documented generateContent call, with the key in its header and never in the URL', async () => {
    const { sent, provider } = gemini(() => ok());
    await provider.reply(input, signal());
    const { url, init, body } = sent[0] ?? { url: '', init: {}, body: '' };
    expect(url).toBe(
      `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_GEMINI_MODEL}:generateContent`,
    );
    expect(url).not.toContain(KEY);
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('x-goog-api-key')).toBe(KEY);
    expect(body).not.toContain(KEY);
  });

  test('sends the system instructions apart from the data, and only the optimized prompt as the user turn', async () => {
    const { sent, provider } = gemini(() => ok());
    await provider.reply(input, signal());
    const body = JSON.parse(sent[0]?.body ?? '') as Record<string, unknown>;
    expect(body).toEqual({
      systemInstruction: { parts: [{ text: input.system }] },
      contents: [{ role: 'user', parts: [{ text: renderUserTurn(input.prompt) }] }],
      generationConfig: {
        maxOutputTokens: input.maxOutputTokens,
        thinkingConfig: { thinkingLevel: 'MINIMAL' },
      },
    });
  });

  test('an older model is not sent a thinking level, which it would refuse', async () => {
    const { fetch, sent } = mockFetch(() => ok());
    await new GeminiChatProvider({ apiKey: KEY, model: 'gemini-2.5-flash', fetch }).reply(input, signal());
    const body = JSON.parse(sent[0]?.body ?? '') as {
      generationConfig: Record<string, unknown>;
    };
    expect(body.generationConfig).toEqual({ maxOutputTokens: input.maxOutputTokens });
  });

  test('passes the service’s signal on', async () => {
    const { sent, provider } = gemini(() => ok());
    const controller = new AbortController();
    await provider.reply(input, controller.signal);
    expect(sent[0]?.init.signal).toBe(controller.signal);
  });

  test('needs a key, and a model name that fits a URL', () => {
    expect(() => new GeminiChatProvider({ apiKey: '' })).toThrow('GEMINI_API_KEY');
    expect(() => new GeminiChatProvider({ apiKey: KEY, model: '../other' })).toThrow('GEMINI_MODEL');
  });
});

describe('the reply', () => {
  test('is the text, with the tokens Gemini counted and the model it names', async () => {
    const { provider } = gemini(() => ok('  רמז קטן  '));
    expect(await provider.reply(input, signal())).toEqual({
      text: 'רמז קטן',
      model: 'gemini-3.5-flash-lite',
      usage: { inputTokens: 120, outputTokens: 18, thinkingTokens: 4, totalTokens: 142 },
    });
  });

  test('leaves out the model’s thinking, and joins the parts', async () => {
    const { provider } = gemini(() =>
      json({
        candidates: [
          {
            content: {
              parts: [{ text: 'secret plan', thought: true }, { text: 'تلميح ' }, { text: 'صغير' }],
            },
            finishReason: 'STOP',
          },
        ],
      }),
    );
    expect((await provider.reply(input, signal())).text).toBe('تلميح صغير');
  });

  test('without usage it has none, and the total is added up when Gemini leaves it out', async () => {
    expect(
      (await gemini(() => ok('x', { usageMetadata: undefined })).provider.reply(input, signal())).usage,
    ).toBe(undefined);
    const partial = gemini(() =>
      ok('x', { usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } }),
    );
    expect((await partial.provider.reply(input, signal())).usage).toEqual({
      inputTokens: 10,
      outputTokens: 5,
      thinkingTokens: 0,
      totalTokens: 15,
    });
  });

  test('a model name that is not a plain name is not passed on', async () => {
    const { provider } = gemini(() => ok('x', { modelVersion: '<b>odd</b>' }));
    expect((await provider.reply(input, signal())).model).toBe(DEFAULT_GEMINI_MODEL);
  });
});

describe('no reply: a fixed code, never the key, the message or Google’s words', () => {
  const googleError = (status: number, statusName: string, details: unknown[] = []) =>
    json(
      { error: { code: status, message: `quoted: שאלת בדיקה ${KEY}`, status: statusName, details } },
      status,
    );

  test.each([
    [
      400,
      'INVALID_ARGUMENT',
      [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason: 'API_KEY_INVALID' }],
      'auth',
    ],
    [401, 'UNAUTHENTICATED', [], 'auth'],
    [403, 'PERMISSION_DENIED', [], 'auth'],
    [400, 'INVALID_ARGUMENT', [], 'bad_request'],
    [404, 'NOT_FOUND', [], 'bad_request'],
    [500, 'INTERNAL', [], 'unavailable'],
    [503, 'UNAVAILABLE', [], 'unavailable'],
    [418, 'UNKNOWN', [], 'http'],
  ])('%i %s → %s', async (status, name, details, code) => {
    const { provider } = gemini(() => googleError(status, name, details));
    const reason = await reasonOf(provider);
    expect(reason).toBe(`GeminiError:${code}`);
    expect(reason).not.toContain('שאלת');
  });

  test('an error body that is not JSON is still a fixed code', async () => {
    const { provider } = gemini(() => new Response('<html>oops</html>', { status: 502 }));
    expect(await reasonOf(provider)).toBe('GeminiError:unavailable');
  });

  test.each([
    ['the prompt was blocked', { promptFeedback: { blockReason: 'SAFETY' } }, 'blocked'],
    [
      'the reply was stopped by safety',
      { candidates: [{ content: { parts: [{ text: 'x' }] }, finishReason: 'SAFETY' }] },
      'blocked',
    ],
    ['prohibited content', { candidates: [{ finishReason: 'PROHIBITED_CONTENT' }] }, 'blocked'],
    [
      'the reply was cut off',
      { candidates: [{ content: { parts: [{ text: 'half a' }] }, finishReason: 'MAX_TOKENS' }] },
      'max_tokens',
    ],
    ['no candidates', { candidates: [] }, 'invalid_response'],
    ['no text', { candidates: [{ content: { parts: [] }, finishReason: 'STOP' }] }, 'invalid_response'],
    [
      'only thinking',
      { candidates: [{ content: { parts: [{ text: 'x', thought: true }] }, finishReason: 'STOP' }] },
      'invalid_response',
    ],
    [
      'text that is not a string',
      { candidates: [{ content: { parts: [{ text: 7 }] }, finishReason: 'STOP' }] },
      'invalid_response',
    ],
    ['not an object', null, 'invalid_response'],
  ])('%s → %s', async (_name, body, code) => {
    expect(await reasonOf(gemini(() => json(body)).provider)).toBe(`GeminiError:${code}`);
  });

  test('a body that is not JSON', async () => {
    expect(await reasonOf(gemini(() => new Response('not json', { status: 200 })).provider)).toBe(
      'GeminiError:invalid_response',
    );
  });

  test('no answer at all is `network`', async () => {
    expect(await reasonOf(gemini(() => Promise.reject(new TypeError('fetch failed'))).provider)).toBe(
      'GeminiError:network',
    );
  });

  test('the service’s timeout is passed on as itself', async () => {
    const controller = new AbortController();
    const { provider } = gemini(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => {
            reject(new DOMException('aborted', 'AbortError'));
          });
        }),
    );
    const replying = provider.reply(input, controller.signal);
    controller.abort(new DOMException('timed out', 'TimeoutError'));
    await expect(replying).rejects.toMatchObject({ name: 'TimeoutError' });
  });

  test('GeminiError says only its code', () => {
    expect(new GeminiError('quota').message).toBe('Gemini gave no reply: quota');
  });
});

describe('the free tier’s quota', () => {
  test('after a 429 it refuses at once, with no call, until the retry delay Google gave has passed', async () => {
    let time = 0;
    const { fetch, provider } = gemini(
      () =>
        json(
          {
            error: {
              code: 429,
              status: 'RESOURCE_EXHAUSTED',
              message: 'quota',
              details: [{ '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '30s' }],
            },
          },
          429,
        ),
      () => time,
    );
    expect(await reasonOf(provider)).toBe('GeminiError:quota');
    time = 29_000;
    expect(await reasonOf(provider)).toBe('GeminiError:cooldown');
    expect(fetch).toHaveBeenCalledTimes(1);
    time = 30_000;
    expect(await reasonOf(provider)).toBe('GeminiError:quota');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('without a retry delay it waits QUOTA_COOLDOWN_MS', async () => {
    let time = 1000;
    let calls = 0;
    const { provider } = gemini(
      () => (++calls === 1 ? json({ error: { code: 429, status: 'RESOURCE_EXHAUSTED' } }, 429) : ok()),
      () => time,
    );
    expect(await reasonOf(provider)).toBe('GeminiError:quota');
    time += QUOTA_COOLDOWN_MS - 1;
    expect(await reasonOf(provider)).toBe('GeminiError:cooldown');
    time += 1;
    expect(await reasonOf(provider)).toBe('replied');
  });
});

describe('Google’s own error is tried once more', () => {
  test('a 503, then a reply: the reply, after two calls', async () => {
    let calls = 0;
    const { fetch, provider } = gemini(() =>
      ++calls === 1 ? json({ error: { code: 503, status: 'UNAVAILABLE' } }, 503) : ok('רמז'),
    );
    expect((await provider.reply(input, signal())).text).toBe('רמז');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('twice: unavailable, after two calls only', async () => {
    const { fetch, provider } = gemini(() => json({ error: { code: 500, status: 'INTERNAL' } }, 500));
    expect(await reasonOf(provider)).toBe('GeminiError:unavailable');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test.each([
    [429, 'RESOURCE_EXHAUSTED'],
    [400, 'INVALID_ARGUMENT'],
    [403, 'PERMISSION_DENIED'],
  ])('%i is not tried again', async (status, name) => {
    const { fetch, provider } = gemini(() => json({ error: { code: status, status: name } }, status));
    await reasonOf(provider);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('not when the service stopped waiting during the wait', async () => {
    const controller = new AbortController();
    const fetch = vi.fn(() => Promise.resolve(json({ error: { code: 503 } }, 503)));
    const provider = new GeminiChatProvider({ apiKey: KEY, fetch, retryDelayMs: 50 });
    const replying = provider.reply(input, controller.signal);
    setTimeout(() => {
      controller.abort(new DOMException('timed out', 'TimeoutError'));
    }, 10);
    await expect(replying).rejects.toMatchObject({ name: 'TimeoutError' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

test('GEMINI_THINKING_LEVEL is the thinking level sent; MINIMAL by default', async () => {
  const { fetch, sent } = mockFetch(() => ok());
  await new GeminiChatProvider({ apiKey: KEY, fetch, thinkingLevel: 'LOW' }).reply(input, signal());
  const body = JSON.parse(sent[0]?.body ?? '') as { generationConfig: { thinkingConfig?: unknown } };
  expect(body.generationConfig.thinkingConfig).toEqual({ thinkingLevel: 'LOW' });
});
