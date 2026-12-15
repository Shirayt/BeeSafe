import request from 'supertest';
import { expect, test } from 'vitest';
import { ForbiddenError, NotFoundError, ValidationError } from '../../src/errors/app-error.ts';
import { appWith, errorOf, memoryLogger } from '../fixtures/app.ts';

test('an AppError is answered with its status, code and message, and details when it has them', async () => {
  const app = appWith((app) => {
    app.get('/not-found', () => {
      throw new NotFoundError('unit_not_found', 'There is no unit "x"');
    });
    app.get('/invalid', () => {
      throw new ValidationError([{ path: 'body.title', message: 'Required' }]);
    });
    app.get('/forbidden', () => {
      throw new ForbiddenError('not_your_unit', 'The unit is not yours');
    });
  });
  expect((await request(app).get('/not-found').expect(404)).body).toEqual({
    error: { code: 'unit_not_found', message: 'There is no unit "x"' },
  });
  expect((await request(app).get('/invalid').expect(400)).body).toEqual({
    error: {
      code: 'invalid_request',
      message: 'The request is not valid',
      details: [{ path: 'body.title', message: 'Required' }],
    },
  });
  expect((await request(app).get('/forbidden').expect(403)).body).toEqual({
    error: { code: 'not_your_unit', message: 'The unit is not yours' },
  });
});

test('an error thrown in an async handler is caught too (Express 5)', async () => {
  const app = appWith((app) => {
    app.get('/async', async () => {
      await Promise.resolve();
      throw new NotFoundError('post_not_found', 'There is no post "x"');
    });
  });
  expect(errorOf(await request(app).get('/async').expect(404)).code).toBe('post_not_found');
});

test('any other error is a 500 that hides its message, and is logged with its stack and request ID', async () => {
  const { logger, lines } = memoryLogger();
  const app = appWith((app) => {
    app.get('/bug', () => {
      throw new Error('password=hunter2 in a message');
    });
  }, logger);
  const response = await request(app).get('/bug').expect(500);
  expect(response.body).toEqual({
    error: { code: 'internal_error', message: 'Something went wrong on the server' },
  });
  expect(JSON.stringify(response.body)).not.toContain('hunter2');
  const logged = lines.find((line) => line.msg === 'Unexpected error');
  expect(logged).toMatchObject({
    level: 50,
    req: { id: response.headers['x-request-id'] },
    err: { message: 'password=hunter2 in a message', stack: expect.stringContaining('Error') as unknown },
  });
});

test("any other problem reading the body is the client's: its 4xx, not a 500", async () => {
  const app = appWith(() => undefined);
  const charset = await request(app)
    .post('/x')
    .set('Content-Type', 'application/json; charset=klingon')
    .send('{}')
    .expect(415);
  expect(errorOf(charset).code).toBe('unsupported_charset');
  const appWithReader = appWith((app) => {
    app.post('/read', () => {
      throw Object.assign(new Error('request aborted'), {
        status: 400,
        type: 'request.aborted',
        expose: true,
      });
    });
  });
  expect(errorOf(await request(appWithReader).post('/read').expect(400))).toEqual({
    code: 'bad_request',
    message: 'The request body could not be read',
  });
});
