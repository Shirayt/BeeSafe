// Section 20, B8 of docs/phone-catalog.md: a saved board says which build saved it, so the server can refuse a tab that is
// still running the other build. The marker comes from how the app was built, never from the unit or the board.
import { http, HttpResponse } from 'msw';
import { afterEach, expect, test, vi } from 'vitest';
import { server } from '../test/server.ts';
import { saveStageState } from './progress.ts';

const sent: unknown[] = [];
const BOARD = { version: 1, cards: ['school-msg'], links: [] };

function listen() {
  sent.length = 0;
  server.use(
    http.put('/api/me/units/:unitId/state/:key', async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ state: { key: 'case', value: BOARD, updatedAt: '' } });
    }),
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
});

test('the version 5 build marks every save', async () => {
  vi.stubEnv('VITE_UNITS_V5_DEMO', '1');
  listen();
  await saveStageState({ unitId: 'stranger', key: 'case', value: BOARD });
  await saveStageState({ unitId: 'stranger', key: 'worlds', value: {} });
  expect(sent).toEqual([
    { value: BOARD, units: 'v5' },
    { value: {}, units: 'v5' },
  ]);
});

test('the live build sends no marker, as before', async () => {
  vi.stubEnv('VITE_UNITS_V5_DEMO', '');
  listen();
  await saveStageState({ unitId: 'stranger', key: 'case', value: BOARD });
  expect(sent).toEqual([{ value: BOARD }]);
});
