// Until the old site is gone (phase 8 of docs/fullstack-plan.md), the ready-made units and the sample feed posts are
// written twice: in backend/content and in legacy/js/content. These tests fail when the two differ, so a change made
// in one place and not in the other is found. Deleted with legacy/.
import type { FeedPost } from '@beesafe/shared';
import { expect, test } from 'vitest';
import {
  I18N_SCRIPTS,
  browserGlobals,
  loadBrowserScripts,
  plain,
} from '../../legacy/scripts/load-browser-scripts.mjs';
import { loadReadyContent } from '../src/content/ready-content.ts';

interface LegacyPost {
  id: string;
  kind: 'u' | 'l';
  unit?: string;
  title: string;
  sum: string;
  who: string;
  role: string;
  col: string;
  ago: string;
  grade: string;
  tags: string[];
  classes: number;
  thx: number;
  say?: string;
  peek?: string;
  gain?: [number, number];
  parts?: string[];
}

const legacy = loadBrowserScripts(
  [
    ...I18N_SCRIPTS,
    'js/content/he/units.js',
    'js/content/he/educator-feed.js',
    'js/shared/json-schema.js',
    'js/shared/unit-template.js',
    'js/shared/units.js',
  ],
  { ...browserGlobals(), Utils: { readSaved: () => null, readProgress: () => ({}) } },
) as unknown as {
  SQU: { all: () => unknown[] };
  Content: { educatorFeed: { posts: LegacyPost[] } };
};

/* The old site writes when a sample post was posted as text; the server's content as a number of days */
const AGO_DAYS: Record<string, number> = {
  'לפני יומיים': 2,
  'לפני 3 ימים': 3,
  'לפני 4 ימים': 4,
  'לפני 5 ימים': 5,
  'לפני שבוע': 7,
  'לפני שבועיים': 14,
};
const DAY_MS = 24 * 60 * 60 * 1000;

const now = new Date('2026-12-14T08:00:00.000Z');
const content = await loadReadyContent(undefined, () => now);

function asServerPost(post: LegacyPost): FeedPost {
  const days = AGO_DAYS[post.ago];
  if (days === undefined) throw new Error(`Add "${post.ago}" to AGO_DAYS`);
  return {
    id: post.id,
    kind: post.kind === 'u' ? 'unit' : 'lesson',
    unitId: post.unit ?? null,
    title: post.title,
    summary: post.sum,
    authorName: post.who,
    authorRole: post.role,
    color: post.col,
    grade: post.grade,
    tags: post.tags,
    classes: post.classes,
    demoThanks: post.thx,
    ...(post.say !== undefined && { say: post.say }),
    ...(post.peek !== undefined && { peek: post.peek }),
    ...(post.gain !== undefined && { gain: post.gain }),
    ...(post.parts !== undefined && { parts: post.parts }),
    createdBy: null,
    createdAt: new Date(now.getTime() - days * DAY_MS).toISOString(),
  };
}

test('the ready-made units are the same, in the same order', () => {
  expect(content.units.map(({ unit }) => unit)).toEqual(plain(legacy.SQU.all()));
});

test('the sample feed posts are the same, in the same order', () => {
  expect(content.feedPosts).toEqual(plain(legacy.Content.educatorFeed.posts).map(asServerPost));
});
