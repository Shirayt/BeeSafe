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

/* A folder of content from the lists given: in Hebrew, and in other languages if given */
async function contentFolder(
  units: unknown,
  posts: unknown = [],
  others: Record<string, { units: unknown; posts?: unknown }> = {},
): Promise<string> {
  const dir = await temporaryFolder();
  for (const [lang, files] of Object.entries({ he: { units, posts }, ...others })) {
    await mkdir(join(dir, lang));
    await writeFile(join(dir, lang, 'units.json'), JSON.stringify(files.units));
    await writeFile(join(dir, lang, 'feed-posts.json'), JSON.stringify(files.posts ?? []));
  }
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

const HEBREW = /[֐-׿]/;

test('every ready-made unit and sample post has an Arabic translation, with no Hebrew left in it', () => {
  const arabic = content.unitTranslations.filter(({ unit }) => unit.lang === 'ar');
  expect(arabic.map(({ unit }) => unit.id)).toEqual(content.units.map(({ unit }) => unit.id));
  for (const { unit } of arabic) expect(JSON.stringify(unit), unit.id).not.toMatch(HEBREW);
  const posts = content.postTranslations.filter(({ lang }) => lang === 'ar');
  expect(posts.map(({ id }) => id)).toEqual(content.feedPosts.map(({ id }) => id));
  for (const { id, text } of posts) expect(JSON.stringify(text), id).not.toMatch(HEBREW);
});

test('a unit in another language with the ID of a Hebrew one is its translation, not a unit of its own', async () => {
  const unit = { ...newUnit(), id: 'one' };
  const translated = { ...structuredClone(unit), lang: 'ar', title: 'وحدة' };
  const loaded = await loadReadyContent(await contentFolder([unit], [], { ar: { units: [translated] } }));
  expect(loaded.units.map((record) => record.unit.lang)).toEqual(['he']);
  expect(loaded.unitTranslations.map((record) => [record.unit.id, record.unit.title])).toEqual([
    ['one', 'وحدة'],
  ]);
});

test('a sample post in another language translates only its texts', async () => {
  const translated = { ...post, title: 'عنوان' };
  const loaded = await loadReadyContent(
    await contentFolder([], [post], { ar: { units: [], posts: [translated] } }),
  );
  expect(loaded.feedPosts).toHaveLength(1);
  expect(loaded.postTranslations.map(({ id, lang, text }) => [id, lang, text.title])).toEqual([
    [post.id, 'ar', 'عنوان'],
  ]);
});

test.each([
  ['changes a value that is not a text', (unit: Record<string, unknown>) => ({ ...unit, n: 9 })],
  [
    'moves a message to another screen',
    (unit: Record<string, unknown>) => {
      const moved = structuredClone(unit) as { s3: { tricky: { screen?: string }[] } };
      const [first] = moved.s3.tricky;
      if (first) first.screen = first.screen === 'chat' ? 'group' : 'chat';
      return moved;
    },
  ],
])('stops on a translated unit that %s', async (_name, change) => {
  const unit = { ...newUnit(), id: 'one', n: 1 };
  const translated = change({ ...structuredClone(unit), lang: 'ar' });
  await expect(
    loadReadyContent(await contentFolder([unit], [], { ar: { units: [translated] } })),
  ).rejects.toThrow(/not a faithful translation/);
});

test('stops on a translated post that changes its tags', async () => {
  const translated = { ...post, tags: ['bullying'] };
  await expect(
    loadReadyContent(await contentFolder([], [post], { ar: { units: [], posts: [translated] } })),
  ).rejects.toThrow(/changes more than the texts/);
});

test('stops on a post tag that is not a topic ID', async () => {
  await expect(loadReadyContent(await contentFolder([], [{ ...post, tags: ['התחזות'] }]))).rejects.toThrow(
    ContentError,
  );
});
