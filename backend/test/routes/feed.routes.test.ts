import request from 'supertest';
import { expect, test } from 'vitest';
import { CLIENT_ORIGIN, errorOf, testApp } from '../fixtures/app.ts';
import { content, newUnit } from '../fixtures/content.ts';

const author = { authorName: 'המחנכת', authorRole: 'יסודי', grade: "ו'" };

test('GET /api/feed lists the posts as the player sees them', async () => {
  const { app, meCookie } = await testApp();
  const response = await request(app)
    .get('/api/feed')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(200);
  const { posts } = response.body as { posts: Record<string, unknown>[] };
  expect(posts).toHaveLength(content.feedPosts.length);
  expect(posts[0]).toMatchObject({ id: 'p1', thankedByMe: false, savedByMe: false, mine: false });
  expect(posts[0]).not.toHaveProperty('createdBy');
});

test('thanks and saves: PUT adds, DELETE removes, both 204 and safe to repeat; an unknown post is a 404', async () => {
  const { app, meCookie } = await testApp();
  const thanks = '/api/feed/posts/p1/thanks';
  await request(app).put(thanks).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN).expect(204);
  await request(app).put(thanks).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN).expect(204);
  await request(app)
    .put('/api/feed/posts/p1/save')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(204);
  const [post] = (
    (await request(app).get('/api/feed').set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN)).body as {
      posts: object[];
    }
  ).posts;
  expect(post).toMatchObject({
    thanks: (content.feedPosts[0]?.demoThanks ?? 0) + 1,
    thankedByMe: true,
    savedByMe: true,
  });
  await request(app).delete(thanks).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN).expect(204);
  await request(app).delete(thanks).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN).expect(204);
  const missing = await request(app)
    .put('/api/feed/posts/nope/thanks')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(404);
  expect(errorOf(missing).code).toBe('post_not_found');
});

test('POST /api/feed/posts publishes the player’s own unit (201), and only their own (403)', async () => {
  const { app, meCookie, otherCookie } = await testApp();
  const created = await request(app)
    .post('/api/units')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ unit: newUnit() })
    .expect(201);
  const { unit } = (created.body as { unit: { unit: { id: string } } }).unit;
  const published = await request(app)
    .post('/api/feed/posts')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ unitId: unit.id, ...author })
    .expect(201);
  expect(published.body).toMatchObject({ post: { unitId: unit.id, mine: true, ...author } });
  const theirs = await request(app)
    .post('/api/feed/posts')
    .set('Cookie', otherCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ unitId: unit.id, ...author })
    .expect(403);
  expect(errorOf(theirs).code).toBe('not_your_unit');
});

test('POST /api/feed/posts: a missing field or too long a quote is a 400', async () => {
  const { app, meCookie } = await testApp();
  await request(app)
    .post('/api/feed/posts')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ unitId: 'bully' })
    .expect(400);
  await request(app)
    .post('/api/feed/posts')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ unitId: 'bully', ...author, say: 'x'.repeat(501) })
    .expect(400);
});

test('GET /api/feed?lang= gives the sample posts in that language; a bad language is a 400', async () => {
  const { app, meCookie } = await testApp();
  const get = (query: string) =>
    request(app).get(`/api/feed${query}`).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN);
  const response = await get('?lang=ar').expect(200);
  const { posts } = response.body as { posts: { id: string; title: string; tags: string[] }[] };
  const translation = content.postTranslations.find(({ id, lang }) => id === 'p1' && lang === 'ar');
  expect(posts[0]).toMatchObject({
    id: 'p1',
    title: translation?.text.title,
    tags: content.feedPosts[0]?.tags,
  });
  expect(errorOf(await get('?lang=../x').expect(400))).toMatchObject({ details: [{ path: 'query.lang' }] });
});
