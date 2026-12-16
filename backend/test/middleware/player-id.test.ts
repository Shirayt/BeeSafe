import request from 'supertest';
import { expect, test } from 'vitest';
import { playerId, playerIdOf } from '../../src/middleware/player-id.ts';
import { appWith, errorOf } from '../fixtures/app.ts';

const ID = '7B0C5C3E-2F2A-4D5E-9A51-3C1F1E2A9B10';

const app = appWith((app) => {
  app.get('/me', playerId, (_req, res) => {
    res.json({ playerId: playerIdOf(res) });
  });
  app.get('/no-middleware', (_req, res) => {
    res.json({ playerId: playerIdOf(res) });
  });
});

test('gives the route the player ID from X-Player-Id, in lower case', async () => {
  const response = await request(app).get('/me').set('X-Player-Id', ID).expect(200);
  expect(response.body).toEqual({ playerId: ID.toLowerCase() });
});

test('a request without the header, or with one that is not a UUID, is a 400 that says which', async () => {
  expect(errorOf(await request(app).get('/me').expect(400)).code).toBe('missing_player_id');
  expect(errorOf(await request(app).get('/me').set('X-Player-Id', 'player-1').expect(400)).code).toBe(
    'invalid_player_id',
  );
});

test('playerIdOf in a route without the middleware is a bug, so a 500', async () => {
  await request(app).get('/no-middleware').set('X-Player-Id', ID).expect(500);
});
