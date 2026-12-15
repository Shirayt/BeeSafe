import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { createApp } from './app.ts';
import { memoryProgress } from './services/progress.ts';
import { fileUnits } from './services/units.ts';

let base = '';
let close = () => {};
before(async () => {
  const units = fileUnits(new URL('../../content/he/units/', import.meta.url));
  const server = createApp({ units, progress: memoryProgress() }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
  close = () => server.close();
});
after(() => close());

const post = (body: unknown) =>
  fetch(`${base}/progress`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
const result = { stars: 3, xp: 225, details: { caught: 13, total: 13, wrongStops: 0 } };

test('GET /units lists the units, and GET /units/:id gives one with its games', async () => {
  const list = await (await fetch(`${base}/units`)).json();
  assert.ok(list.some((u: { id: string }) => u.id === 'stranger'));
  const unit = await (await fetch(`${base}/units/stranger`)).json();
  assert.equal(unit.games[0].gameId, 'time-machine');
  assert.equal((await fetch(`${base}/units/nope`)).status, 404);
});

test('POST /progress saves the result of a game, and GET /progress returns it', async () => {
  const res = await post({ unitId: 'stranger', gameId: 'time-machine', result });
  assert.equal(res.status, 201);
  const mine = await (await fetch(`${base}/progress`)).json();
  assert.deepEqual(mine[0].result, result);
});

test('a lower result does not replace a better one', async () => {
  await post({ unitId: 'stranger', gameId: 'time-machine', result: { stars: 1, xp: 20, details: {} } });
  const mine = await (await fetch(`${base}/progress`)).json();
  assert.equal(mine[0].result.xp, 225);
});

test('POST /progress refuses a result that does not fit the contract, or a game not in the unit', async () => {
  const bad = await post({
    unitId: 'stranger',
    gameId: 'time-machine',
    result: { stars: 5, xp: -1, details: { a: 'x' } },
  });
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).problems.length, 3);
  assert.equal((await post({ unitId: 'stranger', gameId: 'bee-collect', result })).status, 404);
  assert.equal((await post({ unitId: 'stranger', gameId: 'chess', result })).status, 400);
});

test('broken JSON is a 400, not a server error', async () => {
  const res = await fetch(`${base}/progress`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{',
  });
  assert.equal(res.status, 400);
});
