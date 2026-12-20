/**
 * The content of the version 5 demo (docs/phone-catalog.md, step 9d): the ready-made units as whole version 5 documents,
 * from backend/content/<language>/v5-units/<unit ID>.json, and the educator feed's sample posts.
 *
 * It reads nothing else for a unit: no `units.json`, no phone case, Bee Kingdom, Time Machine or Swarm beside it, no
 * `dev-units.json`. A unit is the one document, so what is there is what is played. Everything is checked as it is read,
 * and a mistake stops the server with the file and the problem.
 */
import { readdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import {
  DEFAULT_LANG,
  isRecord,
  parseUnitV5,
  translationProblemsV5,
  type FeedPost,
  type UnitV5,
} from '@beesafe/shared';
import { CONTENT_DIR } from '../config/paths.ts';
import {
  assertUnique,
  ContentError,
  postTranslation,
  readJson,
  readPosts,
  type PostTranslation,
} from './ready-content.ts';

/** A ready-made unit: the document, with the ID it is named by */
export type ReadyUnitV5 = UnitV5 & { id: string };

export interface ReadyContentV5 {
  /** The originals, in the order of their numbers (`n`) */
  units: ReadyUnitV5[];
  /** The same units in the other languages: only their texts differ from the original */
  translations: ReadyUnitV5[];
  feedPosts: FeedPost[];
  postTranslations: PostTranslation[];
}

export async function loadReadyContentV5(
  dir: string = CONTENT_DIR,
  now: () => Date = () => new Date(),
): Promise<ReadyContentV5> {
  /* The default language first, so its units are the originals the others translate */
  const languages = (await readdir(dir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => Number(b === DEFAULT_LANG) - Number(a === DEFAULT_LANG) || a.localeCompare(b));
  const units: ReadyUnitV5[] = [];
  const translations: ReadyUnitV5[] = [];
  const feedPosts: FeedPost[] = [];
  const postTranslations: PostTranslation[] = [];
  const readAt = now();
  for (const lang of languages) {
    const inLang = await readUnits(join(dir, lang, 'v5-units'), lang);
    assertUnique(
      inLang.map(({ id }) => id),
      'unit',
      join(dir, lang),
    );
    for (const unit of inLang) {
      const original = units.find(({ id }) => id === unit.id);
      if (!original) units.push(unit);
      else {
        const found = translationProblemsV5(original, unit);
        if (found.length)
          throw new ContentError(
            `The unit "${unit.id}" in ${lang} is not a faithful translation:\n${found.map(({ path, code }) => `  ${path || '(the unit)'}: ${code}`).join('\n')}`,
          );
        translations.push(unit);
      }
    }
    const postsFile = join(dir, lang, 'feed-posts.json');
    const postsInLang = readPosts(await readJson(postsFile), postsFile, readAt);
    for (const post of postsInLang) {
      const original = feedPosts.find(({ id }) => id === post.id);
      if (!original) feedPosts.push(post);
      else postTranslations.push(postTranslation(original, post, lang, `${postsFile}, post "${post.id}"`));
    }
  }
  const unitIds = new Set(units.map(({ id }) => id));
  for (const post of feedPosts)
    if (post.unitId !== null && !unitIds.has(post.unitId))
      throw new ContentError(
        `The feed post "${post.id}" is about the unit "${post.unitId}", which is not a version 5 unit`,
      );
  /* Numbers, so the map has an order, and no two units are the same one */
  units.sort((a, b) => (a.n ?? 0) - (b.n ?? 0));
  return { units, translations, feedPosts, postTranslations };
}

/** The documents in one language's folder, each named by its unit's ID. A language with no folder has no units */
async function readUnits(folder: string, lang: string): Promise<ReadyUnitV5[]> {
  let names: string[];
  try {
    names = (await readdir(folder)).filter((name) => name.endsWith('.json')).sort();
  } catch (error) {
    if (isRecord(error) && error.code === 'ENOENT') return [];
    throw new ContentError(`Could not read ${folder}`, { cause: error });
  }
  const units: ReadyUnitV5[] = [];
  for (const name of names) {
    const file = join(folder, name);
    const parsed = parseUnitV5(await readJson(file));
    if (!parsed.ok)
      throw new ContentError(
        `${file} does not fit the version 5 unit template:\n${parsed.problems.map((p) => `  ${p.path}: ${p.code} ${JSON.stringify(p.params)}`).join('\n')}`,
      );
    const { unit } = parsed;
    if (unit.id !== basename(name, '.json'))
      throw new ContentError(
        `${file} is for the unit "${String(unit.id)}", not "${basename(name, '.json')}"`,
      );
    if (unit.lang !== lang)
      throw new ContentError(`${file} is in "${unit.lang}", but it is in the folder of "${lang}"`);
    if (unit.n === undefined) throw new ContentError(`${file} has no unit number "n"`);
    units.push({ ...unit, id: unit.id });
  }
  return units;
}
