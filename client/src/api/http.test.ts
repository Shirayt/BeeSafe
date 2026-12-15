import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { server } from '../test/server.ts';
import { ApiError, isApiError, request } from './http.ts';
import { getPlayerId, PLAYER_ID_STORAGE_KEY, resetPlayerIdForTests } from './player-id.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('the player ID', () => {
  test('is made once, as a UUID, and kept for the next visits', () => {
    const id = getPlayerId();
    expect(id).toMatch(UUID);
    expect(getPlayerId()).toBe(id);
    resetPlayerIdForTests();
    expect(getPlayerId()).toBe(id);
    expect(localStorage.getItem(PLAYER_ID_STORAGE_KEY)).toBe(id);
  });

  test('a saved value that is not a UUID is replaced', () => {
    localStorage.setItem(PLAYER_ID_STORAGE_KEY, 'not-an-id');
    expect(getPlayerId()).toMatch(UUID);
  });
});

describe('request', () => {
  test('sends the player ID and JSON, and returns the JSON answer', async () => {
    let sent: Request | undefined;
    server.use(
      http.put('/api/things/:id', async ({ request: received }) => {
        sent = received.clone();
        return HttpResponse.json({ ok: await received.json() });
      }),
    );
    const answer = await request<{ ok: unknown }>('PUT', '/things/1', { body: { a: 1 } });
    expect(answer).toEqual({ ok: { a: 1 } });
    expect(sent?.headers.get('X-Player-Id')).toBe(getPlayerId());
    expect(sent?.headers.get('Content-Type')).toBe('application/json');
    expect(sent?.headers.get('Accept')).toBe('application/json');
  });

  test('a request without a body sends no Content-Type, and 204 is undefined', async () => {
    let contentType: string | null = 'unset';
    server.use(
      http.delete('/api/things/1', ({ request: received }) => {
        contentType = received.headers.get('Content-Type');
        return new HttpResponse(null, { status: 204 });
      }),
    );
    expect(await request('DELETE', '/things/1')).toBeUndefined();
    expect(contentType).toBeNull();
  });

  test('an error answer is an ApiError with the API’s status, code, message and details', async () => {
    server.use(
      http.post('/api/units', () =>
        HttpResponse.json(
          { error: { code: 'invalid_unit', message: 'bad', details: [{ path: 'title' }] } },
          { status: 422 },
        ),
      ),
    );
    const error = await request('POST', '/units', { body: {} }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      code: 'invalid_unit',
      message: 'bad',
      details: [{ path: 'title' }],
    });
    expect(isApiError(error, 422)).toBe(true);
    expect(isApiError(error, 'invalid_unit')).toBe(true);
    expect(isApiError(error, 404)).toBe(false);
  });

  test('an answer that is not the API’s is unexpected_response; none at all is network_error', async () => {
    server.use(
      http.get('/api/proxy', () => new HttpResponse('<h1>Bad gateway</h1>', { status: 502 })),
      http.get('/api/down', () => HttpResponse.error()),
      http.get('/api/not-json', () => new HttpResponse('hello', { status: 200 })),
    );
    await expect(request('GET', '/proxy')).rejects.toMatchObject({
      status: 502,
      code: 'unexpected_response',
    });
    await expect(request('GET', '/down')).rejects.toMatchObject({ status: 0, code: 'network_error' });
    await expect(request('GET', '/not-json')).rejects.toMatchObject({ code: 'unexpected_response' });
  });

  test('a cancelled request rejects with the abort, not an ApiError', async () => {
    server.use(http.get('/api/slow', () => new Promise(() => undefined)));
    const controller = new AbortController();
    const pending = request('GET', '/slow', { signal: controller.signal });
    controller.abort();
    const error = await pending.catch((caught: unknown) => caught);
    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ name: 'AbortError' });
  });
});
