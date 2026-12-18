import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { expect, test } from 'vitest';
import { createApp } from '../../src/app.ts';
import { serveClient } from '../../src/http/serve-client.ts';
import { CLIENT_ORIGIN, memoryLogger, testContainer } from '../fixtures/app.ts';

/** A built client, as `npm run build` leaves it: index.html and the named files in assets/ */
function builtClient(): string {
  const dir = mkdtempSync(join(tmpdir(), 'beesafe-client-'));
  mkdirSync(join(dir, 'assets'));
  writeFileSync(join(dir, 'index.html'), '<!doctype html><div id="root"></div>');
  writeFileSync(join(dir, 'assets', 'index-a1b2c3.js'), 'console.log(1)');
  writeFileSync(join(dir, 'favicon.svg'), '<svg></svg>');
  return dir;
}

async function appServing(dir: string | undefined, supabaseUrl?: string) {
  const { logger } = memoryLogger();
  return createApp({
    config: {
      CLIENT_ORIGIN,
      TRUST_PROXY_HOPS: 0,
      ...(dir && { CLIENT_DIR: dir }),
      ...(supabaseUrl && { SUPABASE_URL: supabaseUrl }),
    },
    container: await testContainer(logger),
    logger,
  });
}

test('every page address gets index.html, which the browser checks again each visit', async () => {
  const app = await appServing(builtClient());
  for (const page of ['/', '/login', '/units/stranger/stages/1']) {
    const response = await request(app).get(page).expect(200);
    expect(response.text, page).toContain('<div id="root">');
    expect(response.headers['cache-control'], page).toBe('no-cache');
  }
});

test('the named files in assets/ may be kept for good, the other files are checked again', async () => {
  const app = await appServing(builtClient());
  const asset = await request(app).get('/assets/index-a1b2c3.js').expect(200);
  expect(asset.headers['cache-control']).toBe('public, max-age=31536000, immutable');
  const icon = await request(app).get('/favicon.svg').expect(200);
  expect(icon.headers['cache-control']).toBe('no-cache');
});

test('/api stays the API: JSON, never the client page', async () => {
  const app = await appServing(builtClient());
  const health = await request(app).get('/api/health').expect(200);
  expect(health.body).toEqual({ status: 'ok' });
  const missing = await request(app).get('/api/nope');
  expect(missing.status).toBeGreaterThanOrEqual(400);
  expect(missing.headers['content-type']).toMatch(/json/);
});

test('without CLIENT_DIR the server serves no page, as in development', async () => {
  const app = await appServing(undefined);
  await request(app).get('/login').expect(404);
});

test('a CLIENT_DIR without index.html stops the server at start', () => {
  expect(() => serveClient(mkdtempSync(join(tmpdir(), 'beesafe-empty-')))).toThrow(/npm run build/);
});

test("the pages may show photos from the project's Supabase storage, and from nowhere else", async () => {
  const app = await appServing(builtClient(), 'https://project.supabase.co');
  const csp = String((await request(app).get('/')).headers['content-security-policy']);
  expect(csp).toContain("img-src 'self' data: https://project.supabase.co");
  expect(csp).toContain("default-src 'self'");
});
