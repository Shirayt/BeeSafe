/**
 * The content that comes with the app: the ready-made units and the sample posts of the educator feed. It is
 * written in backend/content/<language>/ (units.json, feed-posts.json) and read once, when the server starts.
 *
 * The default language's folder is read first, and its units and posts are the originals. A unit or post in
 * another folder with an ID already read is a translation of it: the same unit, its texts in that language, and
 * everything else exactly as the original has it (translationProblems), so the games, the scores and the saved
 * progress work the same in every language. One with a new ID is an original in its own language.
 *
 * Everything is checked as it is read. A mistake in the content is a mistake in the app, so it stops the server
 * with the file and the problem, rather than showing a broken unit to a student.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  DEFAULT_LANG,
  FEED_TAGS,
  isRecord,
  parseRichUnit,
  parseUnit,
  translationProblems,
  type FeedPost,
  type UnitRecord,
} from '@beesafe/shared';
import { z } from 'zod';
import { CONTENT_DIR } from '../config/paths.ts';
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

export interface ReadyContent {
  /** The originals, in the order of the files: the default language first, then as each file lists them */
  units: UnitRecord[];
  /** Ready-made units in another language, each with the ID of its original (`unit.lang` = its language) */
  unitTranslations: UnitRecord[];
  feedPosts: FeedPost[];
  postTranslations: PostTranslation[];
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

export async function loadReadyContent(
  dir: string = CONTENT_DIR,
  now: () => Date = () => new Date(),
): Promise<ReadyContent> {
  /* The default language first, so its units are the originals the others translate */
  const languages = (await readdir(dir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => Number(b === DEFAULT_LANG) - Number(a === DEFAULT_LANG) || a.localeCompare(b));
  const units: UnitRecord[] = [];
  const unitTranslations: UnitRecord[] = [];
  const feedPosts: FeedPost[] = [];
  const postTranslations: PostTranslation[] = [];
  /* One moment for every file, so a post and its translation have the same date */
  const readAt = now();
  for (const lang of languages) {
    const unitsFile = join(dir, lang, 'units.json');
    const inLang = readUnits(await readJson(unitsFile), lang, unitsFile);
    assertUnique(
      inLang.map(({ unit }) => unit.id),
      'unit',
      join(dir, lang),
    );
    for (const record of inLang) {
      const original = units.find(({ unit }) => unit.id === record.unit.id);
      if (!original) units.push(record);
      else {
        assertFaithful(original.unit, record.unit, `${unitsFile}, unit "${record.unit.id}"`);
        unitTranslations.push(record);
      }
    }
    const postsFile = join(dir, lang, 'feed-posts.json');
    const postsInLang = readPosts(await readJson(postsFile), postsFile, readAt);
    assertUnique(
      postsInLang.map(({ id }) => id),
      'feed post',
      join(dir, lang),
    );
    for (const post of postsInLang) {
      const original = feedPosts.find(({ id }) => id === post.id);
      if (!original) feedPosts.push(post);
      else postTranslations.push(postTranslation(original, post, lang, `${postsFile}, post "${post.id}"`));
    }
  }
  const unitIds = new Set(units.map(({ unit }) => unit.id));
  for (const post of feedPosts)
    if (post.unitId !== null && !unitIds.has(post.unitId))
      throw new ContentError(
        `The feed post "${post.id}" is about the unit "${post.unitId}", which does not exist`,
      );
  return { units, unitTranslations, feedPosts, postTranslations };
}

/** Stops on a translation that changes more than the texts of its original */
function assertFaithful(original: unknown, translation: unknown, where: string): void {
  const found = translationProblems(original, translation);
  if (found.length)
    throw new ContentError(
      `${where} is not a faithful translation:\n${found.map(({ path, code }) => `  ${path || '(the unit)'}: ${code}`).join('\n')}`,
    );
}

/** A post in another language: only its texts may differ from the original's */
function postTranslation(original: FeedPost, post: FeedPost, lang: string, where: string): PostTranslation {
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

async function readJson(file: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    throw new ContentError(`Could not read ${file}`, { cause: error });
  }
}

function readUnits(json: unknown, lang: string, file: string): UnitRecord[] {
  if (!Array.isArray(json)) throw new ContentError(`${file} must be a list of units`);
  return json.map((item, i) => {
    const where = `${file}, unit ${String(i)}`;
    const parsed = isRecord(item) && item.rich === true ? parseRichUnit(item) : parseUnit(item);
    if (!parsed.ok)
      throw new ContentError(
        `${where} does not fit the unit template:\n${parsed.problems.map((p) => `  ${p.path}: ${p.code} ${JSON.stringify(p.params)}`).join('\n')}`,
      );
    const { unit } = parsed;
    if (!unit.id) throw new ContentError(`${where} has no "id"`);
    if (unit.lang !== lang)
      throw new ContentError(`${where} ("${unit.id}") is in "${unit.lang}", not in "${lang}"`);
    return { unit: { ...unit, id: unit.id }, createdBy: null, createdAt: null };
  });
}

function readPosts(json: unknown, file: string, now: Date): FeedPost[] {
  const parsed = z.array(samplePost).safeParse(json);
  if (!parsed.success) throw new ContentError(`${file}:\n${z.prettifyError(parsed.error)}`);
  return parsed.data.map(({ daysAgo, ...post }) => ({
    ...post,
    createdBy: null,
    createdAt: new Date(now.getTime() - daysAgo * DAY_MS).toISOString(),
  }));
}

function assertUnique(ids: string[], what: string, dir: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) throw new ContentError(`Two ${what}s in ${dir} have the ID "${id}"`);
    seen.add(id);
  }
}
