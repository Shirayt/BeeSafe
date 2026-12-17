import request from 'supertest';
import { expect, test } from 'vitest';
import { BODY_LIMIT } from '../../src/app.ts';
import { CLIENT_ORIGIN, testApp } from '../fixtures/app.ts';

test('GET /api/health answers that the server is up', async () => {
  const { app } = await testApp();
  const response = await request(app).get('/api/health').expect(200);
  expect(response.body).toEqual({ status: 'ok' });
  expect(response.headers['cache-control']).toBe('no-store');
});

test('a route that does not exist is a 404 in the shape of every error', async () => {
  const { app, meCookie } = await testApp();
  const response = await request(app).get('/api/nope').set('Cookie', meCookie).expect(404);
  expect(response.body).toEqual({ error: { code: 'route_not_found', message: 'There is no GET /api/nope' } });
});

test('a body that is not JSON is a 400, and one larger than the limit a 413', async () => {
  const { app } = await testApp();
  const bad = await request(app)
    .post('/api/health')
    .set('Content-Type', 'application/json')
    .send('{bad')
    .expect(400);
  expect(bad.body).toEqual({ error: { code: 'invalid_json', message: 'The body is not valid JSON' } });
  const large = await request(app)
    .post('/api/health')
    .send({ text: 'x'.repeat(Number.parseInt(BODY_LIMIT, 10) * 1024) })
    .expect(413);
  expect(large.body).toEqual({ error: { code: 'payload_too_large', message: 'The body is too large' } });
});

test('sends the security headers (helmet), and not the name of the framework', async () => {
  const { app } = await testApp();
  const response = await request(app).get('/api/health');
  expect(response.headers).toMatchObject({
    'content-security-policy': expect.stringContaining("default-src 'self'") as unknown,
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'SAMEORIGIN',
  });
  expect(response.headers).not.toHaveProperty('x-powered-by');
});

test('lets only the client call it from a browser (CORS), without the old player ID header', async () => {
  const { app } = await testApp();
  const preflight = await request(app)
    .options('/api/health')
    .set('Origin', CLIENT_ORIGIN)
    .set('Access-Control-Request-Method', 'PUT')
    .set('Access-Control-Request-Headers', 'x-player-id, content-type')
    .expect(204);
  expect(preflight.headers['access-control-allow-origin']).toBe(CLIENT_ORIGIN);
  expect(preflight.headers['access-control-allow-headers']).not.toContain('X-Player-Id');
  const other = await request(app).get('/api/health').set('Origin', 'https://evil.example');
  expect(other.headers['access-control-allow-origin']).not.toBe('https://evil.example');
});

test('every response has a request ID, also in the log; one that came with the request is kept', async () => {
  const { app, lines } = await testApp();
  const response = await request(app).get('/api/health');
  const id = response.headers['x-request-id'];
  expect(id).toMatch(/^[0-9a-f-]{36}$/);
  expect(lines).toContainEqual(
    expect.objectContaining({
      req: { id, method: 'GET', url: '/api/health' },
      res: { statusCode: 200 },
    }),
  );
  const kept = await request(app).get('/api/health').set('X-Request-Id', 'from-the-proxy-1');
  expect(kept.headers['x-request-id']).toBe('from-the-proxy-1');
  const replaced = await request(app).get('/api/health').set('X-Request-Id', 'not ok <script>');
  expect(replaced.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
});

test('the log has no headers, so it never holds what login will put in them', async () => {
  const { app, lines } = await testApp();
  await request(app).get('/api/health').set('Authorization', 'Bearer secret').set('Cookie', 'session=secret');
  expect(JSON.stringify(lines)).not.toContain('secret');
});

test('CORS lets the client send the API’s methods and its headers, and read Location', async () => {
  const { app } = await testApp();
  const preflight = await request(app)
    .options('/api/me')
    .set('Origin', CLIENT_ORIGIN)
    .set('Access-Control-Request-Method', 'PATCH')
    .set('Access-Control-Request-Headers', 'content-type,x-player-id')
    .expect(204);
  expect(preflight.headers['access-control-allow-methods']).toEqual(
    expect.stringMatching(/PATCH.*DELETE|DELETE.*PATCH/),
  );
  expect(preflight.headers['access-control-allow-methods']).toContain('PUT');
  expect(preflight.headers['access-control-allow-headers']).not.toContain('X-Player-Id');
  const response = await request(app).get('/api/health').set('Origin', CLIENT_ORIGIN);
  expect(response.headers['access-control-expose-headers']).toContain('Location');
});

test('no API answer is kept in a cache, errors included: each is about the player asking', async () => {
  const { app, meCookie } = await testApp();
  const units = await request(app).get('/api/units').set('Cookie', meCookie).expect(200);
  expect(units.headers['cache-control']).toBe('no-store');
  const missing = await request(app).get('/api/units/nope').set('Cookie', meCookie).expect(404);
  expect(missing.headers['cache-control']).toBe('no-store');
});

test('cookie writes require the configured origin and students cannot use teacher endpoints', async () => {
  const { app, studentCookie } = await testApp();
  const agent = request(app);
  for (const origin of ['http://192.168.1.20:5173', null]) {
    const patch = agent.patch('/api/me').set('Cookie', studentCookie);
    if (origin) patch.set('Origin', origin);
    await patch.send({ closetSeen: 1 }).expect(403);
  }
  await agent.get('/api/feed').set('Cookie', studentCookie).expect(403);
  await agent
    .post('/api/feed/posts')
    .set('Cookie', studentCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({})
    .expect(403);
  await agent
    .post('/api/units')
    .set('Cookie', studentCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({})
    .expect(403);
  await agent
    .patch('/api/me')
    .set('Cookie', studentCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ closetSeen: 1 })
    .expect(200);
});
