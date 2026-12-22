import { expect, test } from 'vitest';
import { PUBLISHED_POST_COLOR } from '../../src/services/feed.service.ts';
import { content, newUnit } from '../fixtures/content.ts';
import { ME, OTHER, setUpServices } from '../fixtures/services.ts';

const author = { authorName: "המחנכת של ח'2", authorRole: 'חטיבת ביניים', grade: "ח'" };

test('the sample posts, with their made-up thanks, and nothing done by the player', async () => {
  const { feed } = await setUpServices();
  const posts = await feed.list(ME);
  expect(posts.map(({ id }) => id)).toEqual(content.feedPosts.map(({ id }) => id));
  const [first] = posts;
  expect(first).toMatchObject({
    thanks: content.feedPosts[0]?.demoThanks,
    thankedByMe: false,
    savedByMe: false,
    mine: false,
  });
  expect(first).not.toHaveProperty('createdBy');
  expect(first).not.toHaveProperty('demoThanks');
});

test('thanks count everyone’s, on top of the made-up ones; the player sees their own thanks and saves', async () => {
  const { feed } = await setUpServices();
  const base = content.feedPosts[0]?.demoThanks ?? 0;
  await feed.react(ME, 'p1', 'thanks', true);
  await feed.react(ME, 'p1', 'thanks', true);
  await feed.react(OTHER, 'p1', 'thanks', true);
  await feed.react(ME, 'p2', 'save', true);
  const [p1, p2] = await feed.list(ME);
  expect(p1).toMatchObject({ thanks: base + 2, thankedByMe: true, savedByMe: false });
  expect(p2).toMatchObject({ thankedByMe: false, savedByMe: true });
  await feed.react(ME, 'p1', 'thanks', false);
  await feed.react(ME, 'p1', 'thanks', false);
  expect((await feed.list(ME))[0]).toMatchObject({ thanks: base + 1, thankedByMe: false });
});

test('a reaction to a post that does not exist is a 404', async () => {
  const { feed } = await setUpServices();
  await expect(feed.react(ME, 'nope', 'thanks', true)).rejects.toMatchObject({ code: 'post_not_found' });
});

test('publishes the player’s own unit, with its title and summary, first in the feed', async () => {
  const { feed, units } = await setUpServices();
  const { unit } = await units.create({ playerId: ME, role: 'teacher' }, newUnit('יחידה שלי'));
  const post = await feed.publish(ME, { unitId: unit.id, say: '  עבד מצוין  ', ...author });
  expect(post).toEqual({
    id: expect.any(String) as unknown,
    kind: 'unit',
    unitId: unit.id,
    title: 'יחידה שלי',
    summary: unit.summary,
    ...author,
    color: PUBLISHED_POST_COLOR,
    tags: [],
    classes: 1,
    say: 'עבד מצוין',
    thanks: 0,
    thankedByMe: false,
    savedByMe: false,
    mine: true,
    createdAt: expect.any(String) as unknown,
  });
  const [first] = await feed.list(ME);
  expect(first).toEqual(post);
  expect((await feed.list(OTHER))[0]).toMatchObject({ id: post.id, mine: false });
});

test('a ready-made unit, or one another player made, cannot be published', async () => {
  const { feed, units } = await setUpServices();
  const theirs = await units.create({ playerId: OTHER, role: 'teacher' }, newUnit());
  await expect(feed.publish(ME, { unitId: 'bully', ...author })).rejects.toMatchObject({
    status: 403,
    code: 'not_your_unit',
  });
  await expect(feed.publish(ME, { unitId: theirs.unit.id, ...author })).rejects.toMatchObject({
    code: 'not_your_unit',
  });
  await expect(feed.publish(ME, { unitId: 'nope', ...author })).rejects.toMatchObject({
    code: 'unit_not_found',
  });
});

test('a quote that is only spaces is left out', async () => {
  const { feed, units } = await setUpServices();
  const { unit } = await units.create({ playerId: ME, role: 'teacher' }, newUnit());
  expect(await feed.publish(ME, { unitId: unit.id, say: '   ', ...author })).not.toHaveProperty('say');
});

test('in Arabic, a sample post comes with its texts translated, and its tags, numbers and reactions as they are', async () => {
  const { feed } = await setUpServices();
  await feed.react(ME, 'p1', 'thanks', true);
  const [hebrew] = await feed.list(ME);
  const [arabic] = await feed.list(ME, 'ar');
  const translation = content.postTranslations.find(({ id, lang }) => id === 'p1' && lang === 'ar');
  expect(arabic).toEqual({ ...hebrew, ...translation?.text });
  expect(arabic?.title).not.toBe(hebrew?.title);
  expect(arabic?.tags).toEqual(hebrew?.tags);
  expect(await feed.list(ME, 'en')).toEqual(await feed.list(ME));
});
