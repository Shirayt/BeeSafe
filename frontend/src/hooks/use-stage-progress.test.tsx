import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { expect, test } from 'vitest';
import { queryKeys } from '../api/query-keys.ts';
import { player } from '../test/fixtures.ts';
import { testQueryClient } from '../test/render.tsx';
import { score } from '../test/student-api.ts';
import { server } from '../test/server.ts';
import { useStageProgress } from './use-stage-progress.ts';

test('saving XP sends it for the unit and stage, and the scores are fetched again', async () => {
  const sent: unknown[] = [];
  server.use(
    http.put('/api/me/scores/:unitId/:stage', async ({ params, request }) => {
      sent.push({ ...params, body: await request.json() });
      return HttpResponse.json({ score: { unitId: 'bully', stage: 3, bestXp: 40, updatedAt: '' } });
    }),
  );
  const queryClient = testQueryClient();
  queryClient.setQueryData(queryKeys.me.scores, []);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useStageProgress('bully', 3), { wrapper });
  act(() => {
    result.current.saveXp(40);
  });
  await waitFor(() => {
    expect(queryClient.getQueryState(queryKeys.me.scores)?.isInvalidated).toBe(true);
  });
  expect(sent).toEqual([{ unitId: 'bully', stage: '3', body: { xp: 40 } }]);
  expect(result.current.isError).toBe(false);
});

test('a failed save is reported to the stage, which can say so', async () => {
  server.use(http.put('/api/me/scores/:unitId/:stage', () => HttpResponse.error()));
  const queryClient = testQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useStageProgress('bully', 1), { wrapper });
  act(() => {
    result.current.saveXp(10);
  });
  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });
  expect(result.current.error).toMatchObject({ code: 'network_error' });
});

test('the items the kept score opened are given a moment later, and can be closed', async () => {
  server.use(
    http.put('/api/me/scores/:unitId/:stage', () => HttpResponse.json({ score: score('bully', 1, 50) })),
  );
  const queryClient = testQueryClient();
  queryClient.setQueryData(queryKeys.me.player, player());
  queryClient.setQueryData(queryKeys.me.scores, [score('stranger', 1, 30)]);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useStageProgress('bully', 1), { wrapper });
  act(() => {
    result.current.saveXp(50);
  });
  /* From 30 to 80 XP: the items of more than 30 and at most 80 XP */
  await waitFor(() => {
    expect(result.current.unlocked.map(({ item }) => item.id)).toContain('coral');
  });
  for (const { item } of result.current.unlocked) {
    expect(item.unlock?.xp).toBeGreaterThan(30);
    expect(item.unlock?.xp).toBeLessThanOrEqual(80);
  }
  act(() => {
    result.current.closeUnlocked();
  });
  expect(result.current.unlocked).toEqual([]);
});

test('a score that opens nothing shows nothing', async () => {
  server.use(
    http.put('/api/me/scores/:unitId/:stage', () => HttpResponse.json({ score: score('bully', 1, 5) })),
  );
  const queryClient = testQueryClient();
  queryClient.setQueryData(queryKeys.me.player, player());
  queryClient.setQueryData(queryKeys.me.scores, []);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useStageProgress('bully', 1), { wrapper });
  act(() => {
    result.current.saveXp(5);
  });
  await waitFor(() => {
    expect(result.current.isSaving).toBe(false);
  });
  await new Promise((resolve) => setTimeout(resolve, 1700));
  expect(result.current.unlocked).toEqual([]);
});
