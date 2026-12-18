import { FEED_TAGS, type FeedPostView } from '@beesafe/shared';
import { expect, test } from 'vitest';
import ar from '../../../i18n/locales/ar.json';
import he from '../../../i18n/locales/he.json';
import { pseudoText } from '../../../i18n/pseudo.ts';
import {
  ageOf,
  filterPosts,
  formatAge,
  gainOf,
  initialOf,
  matchesText,
  mostThanked,
  OWN_TAG,
  NO_FILTERS,
  postsInLanguage,
  recommendations,
  tagButtons,
  tagLabelKey,
  withOwnTag,
} from './posts.ts';

const post = (fields: Partial<FeedPostView> & { id: string }): FeedPostView => ({
  kind: 'unit',
  unitId: null,
  title: 'כותרת',
  summary: 'תיאור',
  authorName: 'שרה ב.',
  authorRole: 'מורה',
  color: '#fff',
  grade: "ז'",
  tags: [],
  classes: 1,
  createdAt: '2026-12-01T00:00:00.000Z',
  thanks: 0,
  thankedByMe: false,
  savedByMe: false,
  mine: false,
  ...fields,
});

const DAY = 86_400_000;
const NOW = Date.parse('2026-12-15T12:00:00.000Z');

test('a filter shows the posts that have the sign, are of the kind, and have the words', () => {
  const posts = [
    post({ id: 'a', tags: ['התחזות'], title: 'מי באמת כותב?', summary: 'חשבון חדש' }),
    post({ id: 'b', tags: ['בריונות'], kind: 'lesson', title: 'מילים', summary: 'שיעור על התחזות' }),
    post({ id: 'c', tags: ['התחזות', 'בריונות'], kind: 'lesson', title: 'קוד', summary: '' }),
  ];
  const ids = (filters: Partial<typeof NO_FILTERS>) =>
    filterPosts(posts, { ...NO_FILTERS, ...filters }, 'he').map(({ id }) => id);
  expect(ids({})).toEqual(['a', 'b', 'c']);
  expect(ids({ tag: 'התחזות' })).toEqual(['a', 'c']);
  expect(ids({ kind: 'lesson' })).toEqual(['b', 'c']);
  expect(ids({ tag: 'בריונות', kind: 'lesson' })).toEqual(['b', 'c']);
  expect(ids({ query: 'התחזות' })).toEqual(['b']);
  expect(ids({ query: 'חשבון', tag: 'בריונות' })).toEqual([]);
});

test('a search ignores case and accents, and looks in the title and the summary', () => {
  expect(matchesText('Café Society', 'cafe', 'en')).toBe(true);
  expect(matchesText('Café', 'CAFÉ', 'en')).toBe(true);
  expect(matchesText('שִׁיעוּר', 'שיעור', 'he')).toBe(true);
  expect(matchesText('שיעור', 'שיעורים', 'he')).toBe(false);
});

test('the tag buttons are the signs of the posts in order, without repeats, and at most seven', () => {
  const posts = [post({ id: 'a', tags: ['x', 'y'] }), post({ id: 'b', tags: ['y', 'z', 'w1', 'w2', 'w3'] })];
  expect(tagButtons(posts)).toEqual(['x', 'y', 'z', 'w1', 'w2', 'w3']);
  const many = [post({ id: 'c', tags: ['1', '2', '3', '4', '5', '6', '7', '8', '9'] })];
  expect(tagButtons(many)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
});

test('the posts that suit a class are the ones with its sign that grew the share the most, three at most', () => {
  const posts = [
    post({ id: 'small', tags: ['s'], gain: [30, 40] }),
    post({ id: 'other', tags: ['t'], gain: [10, 90] }),
    post({ id: 'none', tags: ['s'] }),
    post({ id: 'big', tags: ['s'], gain: [20, 80] }),
    post({ id: 'mid', tags: ['s'], gain: [20, 50] }),
    post({ id: 'mine', tags: ['s'], gain: [0, 100], mine: true }),
  ];
  expect(gainOf(post({ id: 'x', gain: [30, 40] }))).toBe(10);
  expect(gainOf(post({ id: 'y' }))).toBe(0);
  expect(recommendations(posts, 's').map(({ id }) => id)).toEqual(['big', 'mid', 'small']);
});

test('the most useful are the three most thanked of other teachers, and the order of a tie is kept', () => {
  const posts = [
    post({ id: 'a', thanks: 5 }),
    post({ id: 'b', thanks: 9 }),
    post({ id: 'mine', thanks: 99, mine: true }),
    post({ id: 'c', thanks: 5 }),
    post({ id: 'd', thanks: 1 }),
  ];
  expect(mostThanked(posts).map(({ id }) => id)).toEqual(['b', 'a', 'c']);
});

test('only the player’s own posts get their own tag, first', () => {
  expect(withOwnTag(post({ id: 'a', tags: ['x'] })).tags).toEqual(['x']);
  expect(withOwnTag(post({ id: 'a', tags: ['x'], mine: true })).tags).toEqual([OWN_TAG, 'x']);
});

test('in the test language the posts of others are pseudo and the player’s own are as written', () => {
  const posts = [
    post({ id: 'a', title: 'שלום', tags: ['impersonation'] }),
    post({ id: 'b', title: 'שלום', mine: true }),
  ];
  expect(postsInLanguage(posts, 'he')).toEqual(posts);
  const [others, own] = postsInLanguage(posts, 'en-XA');
  expect(others?.title).toBe(pseudoText('שלום'));
  expect(own?.title).toBe('שלום');
  expect(others?.id).toBe('a');
  /* Tags are topic IDs, which the recommendations and the filters compare: they are not made pseudo */
  expect(others?.tags).toEqual(['impersonation']);
});

test('a tag is named by its topic ID; the player’s own tag has its own text, and an unknown tag none', () => {
  expect(tagLabelKey('impersonation')).toBe('educatorFeed.tags.impersonation');
  expect(tagLabelKey(OWN_TAG)).toBe('units.feedPost.mineTag');
  expect(tagLabelKey('התחזות')).toBeNull();
});

test('every topic ID has a label in Hebrew and in Arabic', () => {
  for (const tag of FEED_TAGS) {
    expect(he.educatorFeed.tags[tag], tag).toBeTruthy();
    expect(ar.educatorFeed.tags[tag], tag).toBeTruthy();
  }
});

test('the circle shows the first letter of the name', () => {
  expect(initialOf('רחל ל.')).toBe('ר');
  expect(initialOf('')).toBe('');
});

test('how long ago: whole days up to a week, then whole weeks, and nothing under a day', () => {
  const ago = (ms: number) => ageOf(new Date(NOW - ms).toISOString(), NOW);
  expect(ago(DAY - 1)).toBeNull();
  expect(ago(-DAY)).toBeNull();
  expect(ageOf('not a date', NOW)).toBeNull();
  expect(ago(DAY)).toEqual({ value: 1, unit: 'day' });
  expect(ago(6 * DAY + 5 * 3_600_000)).toEqual({ value: 6, unit: 'day' });
  expect(ago(7 * DAY)).toEqual({ value: 1, unit: 'week' });
  expect(ago(14 * DAY)).toEqual({ value: 2, unit: 'week' });
});

test('"ago" is in the page’s language, and pseudo in the test language', () => {
  expect(formatAge({ value: 2, unit: 'day' }, 'he')).toBe('לפני יומיים');
  expect(formatAge({ value: 3, unit: 'day' }, 'he')).toBe('לפני 3 ימים');
  expect(formatAge({ value: 1, unit: 'week' }, 'he')).toBe('לפני שבוע');
  expect(formatAge({ value: 2, unit: 'week' }, 'he')).toBe('לפני שבועיים');
  expect(formatAge({ value: 2, unit: 'day' }, 'en-XA')).toBe(pseudoText('לפני יומיים'));
  expect(formatAge({ value: 2, unit: 'day' }, 'en')).toBe('2 days ago');
});
