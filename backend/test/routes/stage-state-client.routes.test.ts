// Section 20, B8 of docs/phone-catalog.md: a saved board says which build saved it. Version 4 and version 5 boards are both
// board version 1, so a browser tab still running the other build would write a board in the wrong shape. The version 5
// server refuses a save without the marker, and the live one a save with it, before anything is written.
import request from 'supertest';
import { describe, expect, test } from 'vitest';
import { CLIENT_ORIGIN, errorOf, testApp } from '../fixtures/app.ts';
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

  test('a save from a tab still running the live build is refused, and nothing is written', async () => {
    const { as } = await setUp();
    const refused = await as('put', path).send({ value: BOARD }).expect(409);
    expect(errorOf(refused)).toMatchObject({
      code: 'client_outdated',
      details: { expected: 'v5', got: 'v4' },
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

describe('on the live server', () => {
  async function setUp() {
    const app = await testApp();
    const as = (method: 'get' | 'put', path: string) =>
      request(app.app)[method](path).set('Cookie', app.meCookie).set('Origin', CLIENT_ORIGIN);
    return { as };
  }
  const path = '/api/me/units/bully/state/case';

  test('a save from the live client is kept, as before', async () => {
    const { as } = await setUp();
    await as('put', path).send({ value: BOARD }).expect(200);
  });

  test('a save from a version 5 client is refused, so a rolled-back server never gets a version 5 board', async () => {
    const { as } = await setUp();
    const refused = await as('put', path).send({ value: BOARD, units: 'v5' }).expect(409);
    expect(errorOf(refused)).toMatchObject({
      code: 'client_outdated',
      details: { expected: 'v4', got: 'v5' },
    });
    await as('put', path).send({ value: BOARD, units: null }).expect(409);
    await as('put', path).send({ value: BOARD, units: 'v4' }).expect(409);
    expect((await as('get', path).expect(200)).body).toEqual({ state: null });
  });
});
