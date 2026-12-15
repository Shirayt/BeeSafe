import request from 'supertest';
import { expect, expectTypeOf, test } from 'vitest';
import { z } from 'zod';
import { parseRequest } from '../../src/http/parse-request.ts';
import { appWith } from '../fixtures/app.ts';

const schemas = {
  params: z.object({ stage: z.coerce.number().int().min(1).max(5) }),
  query: z.object({ lang: z.string().optional() }),
  body: z.object({ xp: z.int().nonnegative() }),
};

const app = appWith((app) => {
  app.put('/stages/:stage', (req, res) => {
    const parsed = parseRequest(req, schemas);
    expectTypeOf(parsed).toEqualTypeOf<{
      params: { stage: number };
      query: { lang?: string | undefined };
      body: { xp: number };
    }>();
    res.json(parsed);
  });
  app.get('/only-params/:id', (req, res) => {
    res.json(parseRequest(req, { params: z.object({ id: z.string() }) }));
  });
});

test('gives the controller the parts of the request, checked and converted', async () => {
  const response = await request(app).put('/stages/2?lang=he').send({ xp: 40 }).expect(200);
  expect(response.body).toEqual({ params: { stage: 2 }, query: { lang: 'he' }, body: { xp: 40 } });
});

test('reads only the parts it has schemas for', async () => {
  const response = await request(app).get('/only-params/bully?extra=1').expect(200);
  expect(response.body).toEqual({ params: { id: 'bully' } });
});

test('a request that does not fit is a 400 with every problem, in every part, at its place', async () => {
  const response = await request(app).put('/stages/9').send({ xp: -1 }).expect(400);
  expect(response.body).toEqual({
    error: {
      code: 'invalid_request',
      message: 'The request is not valid',
      details: [
        { path: 'params.stage', message: expect.any(String) as unknown },
        { path: 'body.xp', message: expect.any(String) as unknown },
      ],
    },
  });
});
