// Section 20 of docs/phone-catalog.md: publishing a teacher's draft is one request, with the revision the page holds.
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import { server } from '../test/server.ts';
import { publishUnitV5 } from './units.ts';

test('publishes the unit from the revision given, and answers with the published unit', async () => {
  const sent: { path: string; body: unknown }[] = [];
  const published = { unit: { id: 'my unit' }, mine: true, status: 'approved', revision: 'r2' };
  server.use(
    http.post('/api/units/:unitId/publish', async ({ request, params }) => {
      sent.push({ path: String(params.unitId), body: await request.json() });
      return HttpResponse.json({ unit: published });
    }),
  );
  expect(await publishUnitV5('my unit', 'r1')).toEqual(published);
  expect(sent).toEqual([{ path: 'my unit', body: { revision: 'r1' } }]);
});
