/**
 * The content that comes with the app: the ready-made units and the sample posts of the educator feed. It is
 * written in backend/content/<language>/ (units.json, feed-posts.json) and read once, when the server starts.
 *
 * Everything is checked as it is read. A mistake in the content is a mistake in the app, so it stops the server
 * with the file and the problem, rather than showing a broken unit to a student.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isRecord, parseRichUnit, parseUnit, type FeedPost, type UnitRecord } from '@beesafe/shared';
import { z } from 'zod';
import { CONTENT_DIR } from '../config/paths.ts';
import { feedPostFields } from '../schemas/records.ts';

export interface ReadyContent {
  /** In the order of the files: by language, then as each file lists them */
  units: UnitRecord[];
  feedPosts: FeedPost[];
}

export class ContentError extends Error {
  override name = 'ContentError';
}

/* A sample post as written in feed-posts.json: how many days ago it was posted, in place of a date, so the
   samples keep their age */
const samplePost = z.strictObject({ ...feedPostFields, daysAgo: z.int().nonnegative() });

const DAY_MS = 24 * 60 * 60 * 1000;

export async function loadReadyContent(
  dir: string = CONTENT_DIR,
  now: () => Date = () => new Date(),
): Promise<ReadyContent> {
  const languages = (await readdir(dir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const units: UnitRecord[] = [];
  const feedPosts: FeedPost[] = [];
  for (const lang of languages) {
    const unitsFile = join(dir, lang, 'units.json');
    units.push(...readUnits(await readJson(unitsFile), lang, unitsFile));
    const postsFile = join(dir, lang, 'feed-posts.json');
    feedPosts.push(...readPosts(await readJson(postsFile), postsFile, now()));
  }
  assertUnique(
    units.map(({ unit }) => unit.id),
    'unit',
    dir,
  );
  assertUnique(
    feedPosts.map(({ id }) => id),
    'feed post',
    dir,
  );
  const unitIds = new Set(units.map(({ unit }) => unit.id));
  for (const post of feedPosts)
    if (post.unitId !== null && !unitIds.has(post.unitId))
      throw new ContentError(
        `The feed post "${post.id}" is about the unit "${post.unitId}", which does not exist`,
      );
  return { units, feedPosts };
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
