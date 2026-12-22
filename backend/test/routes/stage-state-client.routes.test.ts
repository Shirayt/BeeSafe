// Require the v5 client marker before writing stage state.
import request from 'supertest';
import { describe, expect, test } from 'vitest';
import { CLIENT_ORIGIN, errorOf } from '../fixtures/app.ts';
import { testAppV5 } from '../fixtures/app-v5.ts';

const BOARD = { version: 1, cards: ['school-msg'], links: [] };

describe('on the version 5 server', () => {
  async function setUp() {
    const app = await testAppV5();
    const as = (method: 'get' | 'put', path: string) =>
      request(app.app)[method](path).set('Cookie', app.teacherCookie).set('Origin', CLIENT_ORIGIN);
    return { as };
  }
  const path = '/api/me/units/bully/state/case';

  test('a save from the version 5 client is kept', async () => {
    const { as } = await setUp();
    await as('put', path).send({ value: BOARD, units: 'v5' }).expect(200);
    expect((await as('get', path).expect(200)).body).toMatchObject({ state: { value: BOARD } });
  });

  test('a save without the client marker is refused and writes nothing', async () => {
    const { as } = await setUp();
    const refused = await as('put', path).send({ value: BOARD }).expect(409);
    expect(errorOf(refused)).toMatchObject({
      code: 'client_outdated',
      details: { expected: 'v5', got: 'missing' },
    });
    expect((await as('get', path).expect(200)).body).toEqual({ state: null });
  });

  test('every other marker is an outdated page too, not a bad request, and nothing is written', async () => {
    const { as } = await setUp();
    for (const [units, got] of [
      ['v4', 'v4'],
      ['V5', 'V5'],
      [null, 'null'],
      [true, 'true'],
      [5, '5'],
      [{ version: 'v5' }, 'object'],
      [['v5'], 'object'],
    ] as const) {
      const refused = await as('put', path).send({ value: BOARD, units }).expect(409);
      expect(errorOf(refused)).toMatchObject({ code: 'client_outdated', details: { expected: 'v5', got } });
    }
    expect((await as('get', path).expect(200)).body).toEqual({ state: null });
  });

  test('the board itself is still checked strictly', async () => {
    const { as } = await setUp();
    await as('put', path).send({ units: 'v5' }).expect(400);
    await as('put', path).send({ value: BOARD, units: 'v5', extra: 1 }).expect(400);
  });
});
