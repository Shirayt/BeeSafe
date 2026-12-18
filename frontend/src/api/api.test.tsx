import { renderHook, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { expect, test } from 'vitest';
import { player, unitView } from '../test/fixtures.ts';
import { testQueryClient } from '../test/render.tsx';
import { server } from '../test/server.ts';
import { applyChanges, updateMe, useUpdateMe } from './me.ts';
import { saveScore, useSaveStageState } from './progress.ts';
import { queryKeys } from './query-keys.ts';
import { feedQuery, react } from './feed.ts';
import { teacherClassesQuery } from './class-assignments.ts';
import { currentUnitQuery, unitQuery } from './units.ts';
import { createQueryClient } from './query-client.ts';
import { ApiError } from './http.ts';

test('the endpoints are called with their method, path and body', async () => {
  const calls: string[] = [];
  server.use(
    http.all('/api/*', async ({ request }) => {
      const body = request.body ? await request.text() : '';
      calls.push(
        `${request.method} ${new URL(request.url).pathname} ${request.headers.get('Content-Type') ?? ''} ${body}`.trim(),
      );
      if (request.method === 'PATCH') return HttpResponse.json({ player: player() });
      if (request.method === 'PUT' && request.url.includes('scores'))
        return HttpResponse.json({ score: { unitId: 'a b', stage: 2, bestXp: 5, updatedAt: '' } });
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await updateMe({ beeChosen: true });
  await saveScore({ unitId: 'a b', stage: 2, xp: 5 });
  await react({ postId: 'p1', kind: 'thanks', on: false });
  expect(calls).toEqual([
    'PATCH /api/me application/merge-patch+json {"beeChosen":true}',
    'PUT /api/me/scores/a%20b/2 application/json {"xp":5}',
    'DELETE /api/feed/posts/p1/thanks',
  ]);
});

test('a change to the player puts the saved player in the cache, without fetching it again', async () => {
  server.use(http.patch('/api/me', () => HttpResponse.json({ player: player({ closetSeen: 3 }) })));
  const queryClient = testQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useUpdateMe(), { wrapper });
  result.current.mutate({ closetSeen: 3 });
  await waitFor(() => {
    expect(result.current.isSuccess).toBe(true);
  });
  expect(queryClient.getQueryData(queryKeys.me.player)).toMatchObject({ closetSeen: 3 });
});

test('a change is made as the server makes it: a bee slot sent as null goes back to the default', () => {
  const before = player({ beeLook: { color: 'pink', head: 'crown' }, closetSeen: 1 });
  expect(applyChanges(before, { beeLook: { head: null, eyes: 'star' }, closetSeen: 4 })).toEqual({
    ...before,
    beeLook: { color: 'pink', eyes: 'star' },
    closetSeen: 4,
  });
});

function renderUpdateMe() {
  const queryClient = testQueryClient();
  queryClient.setQueryData(queryKeys.me.player, player({ beeLook: { color: 'sun' } }));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, ...renderHook(() => useUpdateMe(), { wrapper }) };
}

test('a change shows in the cache before the server answers', async () => {
  let answer: (() => void) | undefined;
  server.use(
    http.patch(
      '/api/me',
      () =>
        new Promise<Response>((resolve) => {
          answer = () => {
            resolve(HttpResponse.json({ player: player({ beeLook: { color: 'pink' } }) }));
          };
        }),
    ),
  );
  const { queryClient, result } = renderUpdateMe();
  result.current.mutate({ beeLook: { color: 'pink' } });
  await waitFor(() => {
    expect(queryClient.getQueryData(queryKeys.me.player)).toMatchObject({ beeLook: { color: 'pink' } });
  });
  expect(result.current.isPending).toBe(true);
  answer?.();
  await waitFor(() => {
    expect(result.current.isSuccess).toBe(true);
  });
});

test('a change the server refuses is taken back', async () => {
  server.use(
    http.patch('/api/me', () =>
      HttpResponse.json({ error: { code: 'invalid_request', message: 'x' } }, { status: 422 }),
    ),
  );
  const { queryClient, result } = renderUpdateMe();
  result.current.mutate({ beeLook: { color: 'pink' } });
  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });
  expect(queryClient.getQueryData(queryKeys.me.player)).toMatchObject({ beeLook: { color: 'sun' } });
});

test('changes that overlap: the last one to finish fetches the player again, so an earlier answer undoes nothing', async () => {
  let saved = player({ beeLook: { color: 'sun' } });
  const answers: (() => void)[] = [];
  server.use(
    http.patch('/api/me', async ({ request }) => {
      const { beeLook } = (await request.json()) as { beeLook: Record<string, string> };
      saved = applyChanges(saved, { beeLook });
      const answer = saved;
      /* Each answer waits until the test lets it go */
      return new Promise<Response>((resolve) => {
        answers.push(() => {
          resolve(HttpResponse.json({ player: answer }));
        });
      });
    }),
    http.get('/api/me', () => HttpResponse.json({ player: saved })),
  );
  const { queryClient, result } = renderUpdateMe();
  result.current.mutate({ beeLook: { color: 'pink' } });
  result.current.mutate({ beeLook: { head: 'crown' } });
  await waitFor(() => {
    expect(answers).toHaveLength(2);
  });
  /* The first answer knows nothing of the crown; the screen keeps both changes */
  answers[0]?.();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(queryClient.getQueryData(queryKeys.me.player)).toMatchObject({
    beeLook: { color: 'pink', head: 'crown' },
  });
  answers[1]?.();
  await waitFor(() => {
    expect(queryClient.isFetching({ queryKey: queryKeys.me.player })).toBe(0);
    expect(queryClient.isMutating()).toBe(0);
  });
  expect(queryClient.getQueryData(queryKeys.me.player)).toMatchObject({
    beeLook: { color: 'pink', head: 'crown' },
  });
});

test('a stage’s saves go one at a time and in order, and the cache has the newest at once', async () => {
  const sent: unknown[] = [];
  const answers: (() => void)[] = [];
  server.use(
    http.put('/api/me/units/stranger/state/case', async ({ request }) => {
      const { value } = (await request.json()) as { value: unknown };
      sent.push(value);
      return new Promise<Response>((resolve) => {
        answers.push(() => {
          resolve(HttpResponse.json({ state: { key: 'case', value, updatedAt: '' } }));
        });
      });
    }),
    http.get('/api/me/units/stranger/state/case', () =>
      HttpResponse.json({ state: { key: 'case', value: sent.at(-1) ?? null, updatedAt: '' } }),
    ),
  );
  const queryClient = testQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useSaveStageState('stranger', 'case'), { wrapper });
  const cached = () => queryClient.getQueryData(queryKeys.me.stageState('stranger', 'case'));
  result.current.mutate({ cards: ['a'] });
  result.current.mutate({ cards: ['a', 'b'] });
  await waitFor(() => {
    expect(sent).toEqual([{ cards: ['a'] }]);
  });
  expect(cached()).toMatchObject({ value: { cards: ['a', 'b'] } });
  /* The second waits for the first */
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(sent).toHaveLength(1);
  answers[0]?.();
  await waitFor(() => {
    expect(sent).toEqual([{ cards: ['a'] }, { cards: ['a', 'b'] }]);
  });
  answers[1]?.();
  await waitFor(() => {
    expect(queryClient.isMutating()).toBe(0);
  });
  expect(cached()).toMatchObject({ value: { cards: ['a', 'b'] } });
});

test('the app does not ask again after a 4xx, and asks again after a network error', () => {
  const retry = createQueryClient().getDefaultOptions().queries?.retry;
  if (typeof retry !== 'function') throw new Error('retry is not a function');
  expect(retry(0, new ApiError(404, 'unit_not_found', ''))).toBe(false);
  expect(retry(0, new ApiError(0, 'network_error', ''))).toBe(true);
  expect(retry(0, new ApiError(503, 'unexpected_response', ''))).toBe(true);
  expect(retry(2, new ApiError(0, 'network_error', ''))).toBe(false);
});

test('content is asked for in a language, and each language has its own cache entry', async () => {
  const asked: string[] = [];
  server.use(
    http.get('/api/*', ({ request }) => {
      const url = new URL(request.url);
      asked.push(`${url.pathname}${url.search}`);
      const lang = url.searchParams.get('lang') ?? '';
      if (url.pathname.startsWith('/api/units/'))
        return HttpResponse.json({ unit: unitView({ id: 'bully', title: lang, lang }) });
      if (url.pathname === '/api/feed') return HttpResponse.json({ posts: [] });
      return HttpResponse.json({ classes: [], units: [] });
    }),
  );
  const client = testQueryClient();
  const hebrew = await client.query(unitQuery('bully', 'he'));
  const arabic = await client.query(unitQuery('bully', 'ar'));
  expect([hebrew.unit.title, arabic.unit.title]).toEqual(['he', 'ar']);
  expect(client.getQueryData(queryKeys.units.detail('bully', 'he'))).toEqual(hebrew);
  await client.query(currentUnitQuery('bully', 'ar'));
  await client.query(feedQuery('ar'));
  await client.query(teacherClassesQuery('ar'));
  expect(asked).toEqual([
    '/api/units/bully?lang=he',
    '/api/units/bully?lang=ar',
    '/api/units/bully?lang=ar',
    '/api/feed?lang=ar',
    '/api/teacher/classes?lang=ar',
  ]);
});
