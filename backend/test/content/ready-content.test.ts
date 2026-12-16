import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_UNIT_ID, DEFAULT_LANG, parseRichUnit, parseUnit } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { ContentError, loadReadyContent } from '../../src/content/ready-content.ts';
import { content, newUnit } from '../fixtures/content.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';

test('every ready-made unit fits the unit template, and none has an author', () => {
  expect(content.units.length).toBeGreaterThanOrEqual(4);
  for (const { unit, createdBy, createdAt } of content.units) {
    expect(unit.rich === true ? parseRichUnit(unit).ok : parseUnit(unit).ok, unit.id).toBe(true);
    expect([createdBy, createdAt]).toEqual([null, null]);
  }
});

test('the default unit, which a player sees before choosing one, is a ready-made unit in the default language', () => {
  expect(content.units.find(({ unit }) => unit.id === DEFAULT_UNIT_ID)?.unit.lang).toBe(DEFAULT_LANG);
});

test('a sample post is as old as its daysAgo says, counted from when the content is read', async () => {
  const now = new Date('2026-12-14T08:00:00.000Z');
  const { feedPosts } = await loadReadyContent(undefined, () => now);
  expect(feedPosts.length).toBeGreaterThanOrEqual(1);
  for (const post of feedPosts) {
    expect(post.createdBy).toBeNull();
    expect(Date.parse(post.createdAt)).toBeLessThanOrEqual(now.getTime());
    expect('daysAgo' in post).toBe(false);
  }
  expect(feedPosts.find(({ id }) => id === 'p1')?.createdAt).toBe('2026-12-12T08:00:00.000Z');
});

/* A folder of content with one language, from the lists given */
async function contentFolder(units: unknown, posts: unknown = []): Promise<string> {
  const dir = await temporaryFolder();
  await mkdir(join(dir, 'he'));
  await writeFile(join(dir, 'he', 'units.json'), JSON.stringify(units));
  await writeFile(join(dir, 'he', 'feed-posts.json'), JSON.stringify(posts));
  return dir;
}

/* A sample post as feed-posts.json writes it: with daysAgo, and without the fields given when it is read */
const [firstPost] = content.feedPosts;
if (!firstPost) throw new Error('backend/content has no sample post');
const { createdAt: _createdAt, createdBy: _createdBy, ...samplePost } = firstPost;
const post = { ...samplePost, unitId: null, daysAgo: 1 };

test('reads a folder of content in the same way', async () => {
  const dir = await contentFolder([{ ...newUnit(), id: 'one' }], [post]);
  const loaded = await loadReadyContent(dir);
  expect(loaded.units.map(({ unit }) => unit.id)).toEqual(['one']);
  expect(loaded.feedPosts).toHaveLength(1);
});

test.each([
  [
    'a unit that does not fit the template',
    [{ ...newUnit(), id: 'one', title: ' ' }],
    [],
    /unit 0 does not fit[\s\S]*title: missing-text/,
  ],
  ['a unit without an ID', [newUnit()], [], /unit 0 has no "id"/],
  ['a unit in another language', [{ ...newUnit(), id: 'one', lang: 'en' }], [], /is in "en", not in "he"/],
  [
    'two units with one ID',
    [
      { ...newUnit(), id: 'one' },
      { ...newUnit(), id: 'one' },
    ],
    [],
    /Two units .* "one"/,
  ],
  ['a post in another shape', [], [{ ...post, classes: 'many' }], /classes/],
  [
    'a post about a unit that does not exist',
    [],
    [{ ...post, unitId: 'nope' }],
    /unit "nope", which does not exist/,
  ],
])('stops on %s, and says where', async (_name, units, posts, message) => {
  await expect(loadReadyContent(await contentFolder(units, posts))).rejects.toThrow(message);
  await expect(loadReadyContent(await contentFolder(units, posts))).rejects.toThrow(ContentError);
});
