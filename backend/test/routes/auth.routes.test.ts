import request from 'supertest';
import { expect, test, vi } from 'vitest';
import { createApp } from '../../src/app.ts';
import { identityDigest, sessionDigest } from '../../src/auth/digests.ts';
import { ACCOUNT_ATTEMPTS, IP_ATTEMPTS, LoginLimits, WINDOW_MS } from '../../src/auth/login-limits.ts';
import { loadConfig } from '../../src/config/env.ts';
import { createContainer } from '../../src/container.ts';
import { AuthService } from '../../src/services/auth.service.ts';
import { CLIENT_ORIGIN, memoryLogger } from '../fixtures/app.ts';
import { FakeAuthProvider } from '../fixtures/fake-auth-provider.ts';
import { PLAYER_1, PLAYER_2 } from '../repositories/contracts/setup.ts';

const key = '13'.repeat(32);
const credentials = { idNumber: '000000001', password: 'not-a-real-password' };
const alias = 'fictional@example.invalid';
const digest = identityDigest(credentials.idNumber, key);
const profile = { playerId: PLAYER_1, displayName: 'Bee', role: 'teacher' as const, addressForm: null };
const account = { ...profile, authUserId: PLAYER_2, isActive: true };
const config = loadConfig({ NODE_ENV: 'test', DATA_STORE: 'memory', LOGIN_ID_HMAC_KEY: key });
const cookie = (res: request.Response) => String(res.headers['set-cookie']?.[0]).split(';')[0] ?? '';

async function fixture() {
  const { logger, lines } = memoryLogger();
  const provider = new FakeAuthProvider();
  provider.users.set(alias, { password: credentials.password, id: PLAYER_2 });
  let ms = Date.UTC(2026, 11, 17);
  const container = await createContainer(config, logger, {
    testProvider: provider,
    now: () => new Date(ms),
  });
  const { players, accounts, identities, sessions } = container.repositories;
  await players.findOrCreate(PLAYER_1);
  await accounts.save(account);
  await identities.create({ playerId: PLAYER_1, identifierDigest: digest, authAlias: alias, keyVersion: 1 });
  const app = createApp({ logger, config, container });
  const login = (input: unknown = credentials) =>
    request(app)
      .post('/api/auth/login')
      .set('Origin', CLIENT_ORIGIN)
      .send(input as object);
  const session = (value: string) => request(app).get('/api/auth/session').set('Cookie', value);
  const advance = (hours: number) => {
    ms += hours * 3600000;
  };
  return { app, provider, login, session, advance, accounts, lines, sessions };
}

test('new cookie on login, public session fields only, preference update and logout', async () => {
  const { app, login, session, lines, sessions } = await fixture();
  const saved = vi.spyOn(sessions, 'create');
  const first = await login().expect(200, profile);
  const original = cookie(first);
  expect(first.headers['set-cookie']?.[0]).toMatch(/HttpOnly; SameSite=Lax/);
  const raw = original.slice(original.indexOf('=') + 1);
  expect(raw).toMatch(/^[\w-]{43}$/);
  expect(saved.mock.calls[0]?.[0]).toBe(sessionDigest(raw));
  const second = await login().set('Cookie', original).expect(200, profile);
  const current = cookie(second);
  expect(current).not.toBe(original);
  await session(original).expect(401);
  await session(current).expect(200, profile);
  const updated = { ...profile, addressForm: 'neutral' };
  await request(app)
    .put('/api/me/address-form')
    .set('Origin', CLIENT_ORIGIN)
    .set('Cookie', current)
    .send({ addressForm: 'neutral' })
    .expect(200, updated);
  await session(current).expect(200, updated);
  const logout = await request(app)
    .post('/api/auth/logout')
    .set('Origin', CLIENT_ORIGIN)
    .set('Cookie', current)
    .expect(204);
  expect(logout.headers['set-cookie']?.[0]).toContain('Expires=');
  await session(current).expect(401);
  for (const value of [
    credentials.idNumber,
    credentials.password,
    raw,
    sessionDigest(raw),
    digest,
    alias,
    PLAYER_2,
    current,
  ]) {
    expect(JSON.stringify([first.body, second.body, lines])).not.toContain(value);
  }
});
test('same 401 for wrong password, unknown ID, wrong provider user and disabled account', async () => {
  const { login, provider, accounts } = await fixture();
  const wrong = await login({ ...credentials, password: 'wrong' }).expect(401);
  const unknown = await login({ ...credentials, idNumber: '000000002' }).expect(401);
  provider.users.set(alias, { id: PLAYER_1, password: credentials.password });
  const mismatch = await login().expect(401);
  provider.users.set(alias, { id: PLAYER_2, password: credentials.password });
  await accounts.save({ ...account, isActive: false });
  const disabled = await login().expect(401);
  for (const res of [unknown, mismatch, disabled, wrong]) {
    expect(res.body).toEqual(wrong.body);
    expect(res.headers['set-cookie']).toBeUndefined();
  }
  expect(provider.calls).toBe(4);
});
test('only nine ASCII digits, no coercion or whitespace, and invalid check digits work', async () => {
  const { login, provider } = await fixture();
  for (const idNumber of [1, '12345678', '1234567890', ' 000000001', 'abc123456', '000000001\n']) {
    await login({ ...credentials, idNumber }).expect(400);
  }
  expect(provider.calls).toBe(0);
  await login().expect(200);
});
test('idle, absolute expiry and deactivation invalidate sessions', async () => {
  const { login, session, advance, accounts } = await fixture();
  const idle = cookie(await login());
  advance(2);
  await session(idle).expect(401);
  const active = cookie(await login());
  for (let i = 1; i <= 7; i++) {
    advance(1);
    await session(active).expect(200);
  }
  advance(1);
  await session(active).expect(401);
  const disabled = cookie(await login());
  await accounts.save({ ...account, isActive: false });
  await session(disabled).expect(401);
  await accounts.save(account);
  await session(disabled).expect(401);
});
test('logout clears an expired cookie and succeeds when repeated without a cookie', async () => {
  const { app, login, advance, session } = await fixture();
  const value = cookie(await login());
  advance(2);
  await session(value).expect(401);
  for (const previous of [value, undefined]) {
    const req = request(app).post('/api/auth/logout').set('Origin', CLIENT_ORIGIN);
    if (previous) req.set('Cookie', previous);
    const response = await req.expect(204);
    expect(response.headers['set-cookie']?.[0]).toMatch(/^beesafe=;.*Expires=.*HttpOnly/);
  }
});

test('foreign and absent origins cannot mutate cookies or preferences, legacy header alone does not authenticate', async () => {
  const { app, login, session, provider } = await fixture();
  const value = cookie(await login());
  for (const origin of ['https://foreign.example', 'null', '']) {
    for (const req of [
      request(app).post('/api/auth/login'),
      request(app).post('/api/auth/logout'),
      request(app).put('/api/me/address-form'),
    ]) {
      if (origin) req.set('Origin', origin);
      await req.set('Cookie', value).send({}).expect(403);
    }
  }
  for (const req of [request(app).get('/api/auth/session'), request(app).put('/api/me/address-form')]) {
    await req.set('Origin', CLIENT_ORIGIN).set('X-Player-Id', PLAYER_1).expect(401);
  }
  await request(app)
    .put('/api/me/address-form')
    .set('Origin', CLIENT_ORIGIN)
    .send({ addressForm: 'neutral' })
    .expect(401);
  await session(value).expect(200, profile);
  expect(provider.calls).toBe(1);
});
test('per-account attempts are limited independently, including unknown IDs', async () => {
  const { login, advance, provider } = await fixture();
  const unknown = { ...credentials, idNumber: '000000002' };
  for (let i = 0; i < ACCOUNT_ATTEMPTS; i++) await login(unknown).expect(401);
  await login(unknown).expect(429);
  expect(provider.calls).toBe(ACCOUNT_ATTEMPTS);
  await login().expect(200);
  advance(1);
  await login(unknown).expect(401);
}, 10000);
test('an outage of the provider does not use up the attempts of an account', async () => {
  const { login, provider } = await fixture();
  const outage = vi.spyOn(provider, 'verify').mockRejectedValue(new Error('no answer'));
  for (let i = 0; i <= ACCOUNT_ATTEMPTS; i++) await login().expect(503);
  outage.mockRestore();
  await login().expect(200, profile);
});
test('shared IP limit is separate, generous and expires', () => {
  const limits = new LoginLimits();
  for (let i = 0; i < IP_ATTEMPTS; i++) limits.checkIp('one', new Date(0));
  expect(() => {
    limits.checkIp('one', new Date(0));
  }).toThrow();
  limits.checkIp('two', new Date(0));
  limits.checkIp('one', new Date(WINDOW_MS));
});
test('unexpected provider errors and malformed requests never echo secrets into logs or response bodies', async () => {
  const { app, provider, lines, login } = await fixture();
  const secret = [credentials.idNumber, credentials.password, digest, alias].join('/');
  vi.spyOn(provider, 'verify').mockRejectedValue(new Error(secret));
  const result = await login().set('X-Request-Id', digest).expect(503);
  const invalid = await request(app)
    .post('/api/auth/login?debug=' + digest)
    .set('Origin', CLIENT_ORIGIN)
    .send({ [secret]: 1 })
    .expect(400);
  for (const item of secret.split('/'))
    expect(JSON.stringify([lines, result.body, invalid.body])).not.toContain(item);
});
test('the log says why login is unavailable by name and code only', async () => {
  const { provider, lines, login } = await fixture();
  const failure = Object.assign(new Error(credentials.password), { code: '42P01' });
  vi.spyOn(provider, 'verify').mockRejectedValue(failure);
  const response = await login().expect(503);
  expect(response.body).toEqual({
    error: { code: 'auth_unavailable', message: 'Login is not available now' },
  });
  expect(lines).toContainEqual(
    expect.objectContaining({ err: expect.objectContaining({ reason: 'Error:42P01' }) as unknown }),
  );
  expect(JSON.stringify(lines)).not.toContain(credentials.password);
});
test('the login limit counts by the address the trusted proxy gives, and ignores it without one', async () => {
  const { logger } = memoryLogger();
  for (const [hops, address] of [
    [0, /127\.0\.0\.1$/],
    [1, /^203\.0\.113\.7$/],
  ] as const) {
    const container = await createContainer(config, logger, { testProvider: new FakeAuthProvider() });
    const checkIp = vi.spyOn(AuthService.prototype, 'checkIp');
    await request(createApp({ logger, config: { ...config, TRUST_PROXY_HOPS: hops }, container }))
      .post('/api/auth/login')
      .set('Origin', CLIENT_ORIGIN)
      .set('X-Forwarded-For', '198.51.100.1, 203.0.113.7')
      .send({})
      .expect(400);
    expect(checkIp).toHaveBeenLastCalledWith(expect.stringMatching(address));
    checkIp.mockRestore();
  }
});
test('production does not start without the login settings', async () => {
  await expect(createContainer({ ...config, NODE_ENV: 'production' }, memoryLogger().logger)).rejects.toThrow(
    'The local store cannot run in production',
  );
});
test('fake provider cannot start in production', async () => {
  await expect(
    createContainer({ ...config, NODE_ENV: 'production' }, memoryLogger().logger, {
      testProvider: new FakeAuthProvider(),
    }),
  ).rejects.toThrow('The local store cannot run in production');
});
