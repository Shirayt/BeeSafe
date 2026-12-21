import { readFile } from 'node:fs/promises';
import { DEFAULT_LANG, FEED_TAGS, type FeedPost } from '@beesafe/shared';
import { z } from 'zod';
import { feedPostFields } from '../schemas/records.ts';

/** The texts of a sample post, the part a translation changes */
export const POST_TEXT_FIELDS = [
  'title',
  'summary',
  'authorName',
  'authorRole',
  'grade',
  'say',
  'peek',
  'parts',
] as const satisfies readonly (keyof FeedPost)[];
export type PostText = Pick<FeedPost, (typeof POST_TEXT_FIELDS)[number]>;

/** A sample post's texts in another language */
export interface PostTranslation {
  id: string;
  lang: string;
  text: PostText;
}

export class ContentError extends Error {
  override name = 'ContentError';
}

/* A sample post as written in feed-posts.json: how many days ago it was posted, in place of a date, so the
   samples keep their age. Its tags are topic IDs, so a misspelt one stops the server rather than match nothing */
const samplePost = z.strictObject({
  ...feedPostFields,
  tags: z.array(z.enum(FEED_TAGS)),
  daysAgo: z.int().nonnegative(),
});

const DAY_MS = 24 * 60 * 60 * 1000;

/** A post in another language: only its texts may differ from the original's */
export function postTranslation(
  original: FeedPost,
  post: FeedPost,
  lang: string,
  where: string,
): PostTranslation {
  const texts = new Set<string>(POST_TEXT_FIELDS);
  const rest = (value: FeedPost) =>
    JSON.stringify(
      Object.entries(value)
        .filter(([key]) => !texts.has(key))
        .sort(([a], [b]) => a.localeCompare(b)),
    );
  const present = (value: FeedPost) => POST_TEXT_FIELDS.filter((key) => value[key] !== undefined).join();
  if (rest(original) !== rest(post) || present(original) !== present(post))
    throw new ContentError(`${where} changes more than the texts of the post in ${DEFAULT_LANG}`);
  const text = Object.fromEntries(
    POST_TEXT_FIELDS.filter((key) => post[key] !== undefined).map((key) => [key, post[key]]),
  ) as PostText;
  return { id: post.id, lang, text };
}

export async function readJson(file: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    throw new ContentError(`Could not read ${file}`, { cause: error });
  }
}

export function readPosts(json: unknown, file: string, now: Date): FeedPost[] {
  const parsed = z.array(samplePost).safeParse(json);
  if (!parsed.success) throw new ContentError(`${file}:\n${z.prettifyError(parsed.error)}`);
  return parsed.data.map(({ daysAgo, ...post }) => ({
    ...post,
    createdBy: null,
    createdAt: new Date(now.getTime() - daysAgo * DAY_MS).toISOString(),
  }));
}

export function assertUnique(ids: string[], what: string, dir: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) throw new ContentError(`Two ${what}s in ${dir} have the ID "${id}"`);
    seen.add(id);
  }
}
