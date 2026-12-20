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
import { basename, join } from 'node:path';
import {
  DEFAULT_LANG,
  FEED_TAGS,
  isRecord,
  parseRichUnit,
  parseUnit,
  problemsOfBeeKingdom,
  problemsOfSwarm,
  problemsOfTimeMachine,
  problemsOfPhoneCase,
  translationProblems,
  translationProblemsV5,
  type BeeKingdom,
  type Swarm,
  type TimeMachine,
  type FeedPost,
  type PhoneCase,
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

/** The phone case (stage 1) of a unit in one language: version 5, ahead of the unit template (docs/phone-catalog.md) */
export interface PhoneCaseRecord {
  unitId: string;
  lang: string;
  phoneCase: PhoneCase;
}

/** Stage 2 (the Bee Kingdom, version 5 `s2`) of a unit in one language, beside the unit like its phone case */
export interface BeeKingdomRecord {
  unitId: string;
  lang: string;
  beeKingdom: BeeKingdom;
}
/** Stage 4 (the Swarm, version 5 `s4`) of a unit in one language, beside the unit like its Time Machine */
export interface SwarmRecord {
  unitId: string;
  lang: string;
  swarm: Swarm;
}

export interface TimeMachineRecord {
  unitId: string;
  lang: string;
  timeMachine: TimeMachine;
}

export interface ReadyContent {
  /** The originals, in the order of the files: the default language first, then as each file lists them */
  units: UnitRecord[];
  /** Ready-made units in another language, each with the ID of its original (`unit.lang` = its language) */
  unitTranslations: UnitRecord[];
  feedPosts: FeedPost[];
  postTranslations: PostTranslation[];
  /** The phone cases the server sends with their units, from backend/content/<language>/phone-cases/<unit ID>.json */
  phoneCases: PhoneCaseRecord[];
  /** The Bee Kingdoms the server sends with their units, from backend/content/<language>/bee-kingdoms/<unit ID>.json */
  beeKingdoms: BeeKingdomRecord[];
  timeMachines: TimeMachineRecord[];
  /** The Swarms the server sends with their units, from backend/content/<language>/swarms/<unit ID>.json */
  swarms: SwarmRecord[];
  /**
   * The IDs of the ready-made units left out of this content because they are still being built (production only,
   * see `dev-units.json`). The database may already hold them from an earlier run, so syncReadyContent hides them
   */
  withheldUnitIds: string[];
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
  options: { hideDevUnits?: boolean } = {},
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
  const phoneCases: PhoneCaseRecord[] = [];
  const beeKingdoms: BeeKingdomRecord[] = [];
  const timeMachines: TimeMachineRecord[] = [];
  const swarms: SwarmRecord[] = [];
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
    const casesInLang = await readPhoneCases(join(dir, lang, 'phone-cases'), lang);
    for (const { unitId } of casesInLang)
      if (!inLang.some(({ unit }) => unit.id === unitId))
        throw new ContentError(
          `${join(dir, lang, 'phone-cases', unitId)}.json is for a unit that is not in ${unitsFile}`,
        );
    phoneCases.push(...casesInLang);
    const kingdomsInLang = await readBeeKingdoms(join(dir, lang, 'bee-kingdoms'), lang);
    for (const { unitId } of kingdomsInLang)
      if (!inLang.some(({ unit }) => unit.id === unitId))
        throw new ContentError(
          `${join(dir, lang, 'bee-kingdoms', unitId)}.json is for a unit that is not in ${unitsFile}`,
        );
    beeKingdoms.push(...kingdomsInLang);
    const machinesInLang = await readTimeMachines(join(dir, lang, 'time-machines'), lang);
    for (const { unitId } of machinesInLang)
      if (!inLang.some(({ unit }) => unit.id === unitId))
        throw new ContentError(
          `${join(dir, lang, 'time-machines', unitId)}.json is for a unit that is not in ${unitsFile}`,
        );
    timeMachines.push(...machinesInLang);
    const swarmsInLang = await readSwarms(join(dir, lang, 'swarms'), lang);
    for (const { unitId } of swarmsInLang)
      if (!inLang.some(({ unit }) => unit.id === unitId))
        throw new ContentError(
          `${join(dir, lang, 'swarms', unitId)}.json is for a unit that is not in ${unitsFile}`,
        );
    swarms.push(...swarmsInLang);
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
  assertPhoneCases(phoneCases, [...units, ...unitTranslations]);
  assertBeeKingdoms(beeKingdoms, [...units, ...unitTranslations]);
  assertTimeMachines(timeMachines, [...units, ...unitTranslations]);
  assertSwarms(swarms, [...units, ...unitTranslations]);
  const devUnits = await readDevUnits(dir, units);
  if (!options.hideDevUnits)
    return {
      units,
      unitTranslations,
      feedPosts,
      postTranslations,
      phoneCases,
      beeKingdoms,
      timeMachines,
      swarms,
      withheldUnitIds: [],
    };
  /* Production: the units still being built are not in the content at all, so no one can be assigned or open them */
  const shown = ({ unit }: UnitRecord) => !devUnits.has(unit.id);
  return {
    units: units.filter(shown),
    unitTranslations: unitTranslations.filter(shown),
    feedPosts: feedPosts.filter(({ unitId }) => unitId === null || !devUnits.has(unitId)),
    postTranslations,
    phoneCases: phoneCases.filter(({ unitId }) => !devUnits.has(unitId)),
    beeKingdoms: beeKingdoms.filter(({ unitId }) => !devUnits.has(unitId)),
    timeMachines: timeMachines.filter(({ unitId }) => !devUnits.has(unitId)),
    swarms: swarms.filter(({ unitId }) => !devUnits.has(unitId)),
    withheldUnitIds: [...devUnits],
  };
}

/**
 * The units listed in `dev-units.json` (IDs): in the content for development and tests, left out in production until
 * all four of their stages are their own. A missing file lists none; an ID that is not a unit stops the server
 */
async function readDevUnits(dir: string, units: UnitRecord[]): Promise<Set<string>> {
  const file = join(dir, 'dev-units.json');
  let json: unknown;
  try {
    json = await readJson(file);
  } catch (error) {
    if (error instanceof ContentError && isRecord(error.cause) && error.cause.code === 'ENOENT')
      return new Set();
    throw error;
  }
  const ids = z.array(z.string()).parse(json);
  for (const id of ids)
    if (!units.some(({ unit }) => unit.id === id))
      throw new ContentError(`${file} lists "${id}", which is not a unit`);
  return new Set(ids);
}

/**
 * The cases in a language's folder, one file per unit, named by the unit's ID. A folder that is not there is a language
 * with no cases. Each is checked against the phone case template as it is read
 */
async function readPhoneCases(folder: string, lang: string): Promise<PhoneCaseRecord[]> {
  let names: string[];
  try {
    names = (await readdir(folder)).filter((name) => name.endsWith('.json')).sort();
  } catch (error) {
    if (isRecord(error) && error.code === 'ENOENT') return [];
    throw new ContentError(`Could not read ${folder}`, { cause: error });
  }
  const records: PhoneCaseRecord[] = [];
  for (const name of names) {
    const file = join(folder, name);
    const json = await readJson(file);
    const found = problemsOfPhoneCase(json);
    if (found.length)
      throw new ContentError(
        `${file} does not fit the phone case template:\n${found.map((p) => `  ${p.path}: ${p.code} ${JSON.stringify(p.params)}`).join('\n')}`,
      );
    /* Checked: the value is a phone case */
    records.push({ unitId: basename(name, '.json'), lang, phoneCase: json as PhoneCase });
  }
  return records;
}

/** The Bee Kingdoms in a language's folder, one file per unit, named by the unit's ID, each checked as it is read */
async function readBeeKingdoms(folder: string, lang: string): Promise<BeeKingdomRecord[]> {
  let names: string[];
  try {
    names = (await readdir(folder)).filter((name) => name.endsWith('.json')).sort();
  } catch (error) {
    if (isRecord(error) && error.code === 'ENOENT') return [];
    throw new ContentError(`Could not read ${folder}`, { cause: error });
  }
  const records: BeeKingdomRecord[] = [];
  for (const name of names) {
    const file = join(folder, name);
    const json = await readJson(file);
    const found = problemsOfBeeKingdom(json);
    if (found.length)
      throw new ContentError(
        `${file} does not fit the Bee Kingdom template:\n${found.map((p) => `  ${p.path}: ${p.code} ${JSON.stringify(p.params)}`).join('\n')}`,
      );
    /* Checked: the value is a Bee Kingdom */
    records.push({ unitId: basename(name, '.json'), lang, beeKingdom: json as BeeKingdom });
  }
  return records;
}

/**
 * Stage 2 of a rich unit has no `s2` in its unit, so it needs its Bee Kingdom in every language it is played in, and a
 * translation of one changes only its texts. A unit with its own `s2` has no use for another one
 */
function assertBeeKingdoms(kingdoms: BeeKingdomRecord[], units: UnitRecord[]): void {
  const kingdomOf = (unitId: string, lang: string) =>
    kingdoms.find((found) => found.unitId === unitId && found.lang === lang);
  for (const { unit } of units)
    if (unit.rich === true && !kingdomOf(unit.id, unit.lang))
      throw new ContentError(
        `The unit "${unit.id}" (${unit.lang}) has no stage 2 of its own, and no Bee Kingdom in ${unit.lang}`,
      );
  for (const { unitId } of kingdoms) {
    const record = units.find(({ unit }) => unit.id === unitId);
    if (record?.unit.rich !== true)
      throw new ContentError(`The unit "${unitId}" has its own s2, so it has no Bee Kingdom beside it`);
    const original = kingdomOf(unitId, DEFAULT_LANG);
    if (!original)
      throw new ContentError(
        `The unit "${unitId}" has a Bee Kingdom, but not in ${DEFAULT_LANG}, its original language`,
      );
    for (const { unit } of units.filter((each) => each.unit.id === unitId)) {
      const translation = kingdomOf(unitId, unit.lang);
      if (!translation)
        throw new ContentError(`The unit "${unitId}" is in ${unit.lang}, but its Bee Kingdom is not`);
      if (translation === original) continue;
      const found = translationProblemsV5({ s2: original.beeKingdom }, { s2: translation.beeKingdom });
      if (found.length)
        throw new ContentError(
          `The Bee Kingdom of "${unitId}" in ${unit.lang} is not a faithful translation:\n${found.map(({ path, code }) => `  ${path}: ${code}`).join('\n')}`,
        );
    }
  }
}
/** The Swarms in a language's folder, one file per unit, named by the unit's ID, each checked as it is read */
async function readSwarms(folder: string, lang: string): Promise<SwarmRecord[]> {
  let names: string[];
  try {
    names = (await readdir(folder)).filter((name) => name.endsWith('.json')).sort();
  } catch (error) {
    if (isRecord(error) && error.code === 'ENOENT') return [];
    throw new ContentError(`Could not read ${folder}`, { cause: error });
  }
  const records: SwarmRecord[] = [];
  for (const name of names) {
    const file = join(folder, name);
    const json = await readJson(file);
    const found = problemsOfSwarm(json);
    if (found.length)
      throw new ContentError(
        `${file} does not fit the Swarm template:\n${found.map((p) => `  ${p.path}: ${p.code} ${JSON.stringify(p.params)}`).join('\n')}`,
      );
    /* Checked: the value is a Swarm */
    records.push({ unitId: basename(name, '.json'), lang, swarm: json as Swarm });
  }
  return records;
}

/**
 * A rich unit's stage 4 comes beside it, in every language it is played in: the friend's gender and the lesson are only
 * there. A translation of one changes only its texts. A unit with its own s4 only (not rich) has no use for another one.
 * Where a rich unit has an s4 of its own as well, the Swarm repeats its friend, scenario and actions exactly, so the
 * two cannot say different things
 */
function assertSwarms(swarms: SwarmRecord[], units: UnitRecord[]): void {
  const swarmOf = (unitId: string, lang: string) =>
    swarms.find((found) => found.unitId === unitId && found.lang === lang);
  for (const { unit } of units)
    if (unit.rich === true && !swarmOf(unit.id, unit.lang))
      throw new ContentError(`The unit "${unit.id}" (${unit.lang}) has no Swarm in ${unit.lang}`);
  for (const { unitId, lang, swarm } of swarms) {
    const record = units.find(({ unit }) => unit.id === unitId && unit.lang === lang);
    if (record?.unit.rich !== true)
      throw new ContentError(`The unit "${unitId}" is not rich, so it has no Swarm beside it`);
    const own: unknown = record.unit.s4;
    if (own !== undefined) {
      const { friend, scenario, helpful, harmful } = swarm;
      const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
      if (!same(own, { ...(own as object), friend, scenario, helpful, harmful }))
        throw new ContentError(
          `The Swarm of "${unitId}" in ${lang} does not repeat the friend, scenario and actions of its s4`,
        );
    }
  }
  for (const { unitId } of swarms) {
    const original = swarmOf(unitId, DEFAULT_LANG);
    if (!original)
      throw new ContentError(
        `The unit "${unitId}" has a Swarm, but not in ${DEFAULT_LANG}, its original language`,
      );
    for (const { unit } of units.filter((each) => each.unit.id === unitId)) {
      const translation = swarmOf(unitId, unit.lang);
      if (!translation)
        throw new ContentError(`The unit "${unitId}" is in ${unit.lang}, but its Swarm is not`);
      if (translation === original) continue;
      const found = translationProblemsV5({ s4: original.swarm }, { s4: translation.swarm });
      if (found.length)
        throw new ContentError(
          `The Swarm of "${unitId}" in ${unit.lang} is not a faithful translation:\n${found.map(({ path, code }) => `  ${path}: ${code}`).join('\n')}`,
        );
    }
  }
}

async function readTimeMachines(folder: string, lang: string): Promise<TimeMachineRecord[]> {
  let names: string[];
  try {
    names = (await readdir(folder)).filter((name) => name.endsWith('.json')).sort();
  } catch (error) {
    if (isRecord(error) && error.code === 'ENOENT') return [];
    throw new ContentError(`Could not read ${folder}`, { cause: error });
  }
  const records: TimeMachineRecord[] = [];
  for (const name of names) {
    const file = join(folder, name);
    const json = await readJson(file);
    const found = problemsOfTimeMachine(json);
    if (found.length)
      throw new ContentError(
        `${file} does not fit the Time Machine template:\n${found.map((p) => `  ${p.path}: ${p.code} ${JSON.stringify(p.params)}`).join('\n')}`,
      );
    /* Checked: the value is a Time Machine */
    records.push({ unitId: basename(name, '.json'), lang, timeMachine: json as TimeMachine });
  }
  return records;
}

/**
 * Stage 3 of a rich unit has no `s3` in its unit, so it needs its Time Machine in every language it is played in, and a
 * translation of one changes only its texts. A unit with its own `s3` has no use for another one
 */
function assertTimeMachines(machines: TimeMachineRecord[], units: UnitRecord[]): void {
  const machineOf = (unitId: string, lang: string) =>
    machines.find((found) => found.unitId === unitId && found.lang === lang);
  for (const { unit } of units)
    if (unit.rich === true && !machineOf(unit.id, unit.lang))
      throw new ContentError(
        `The unit "${unit.id}" (${unit.lang}) has no stage 3 of its own, and no Time Machine in ${unit.lang}`,
      );
  for (const { unitId } of machines) {
    const record = units.find(({ unit }) => unit.id === unitId);
    if (record?.unit.rich !== true)
      throw new ContentError(`The unit "${unitId}" has its own s3, so it has no Time Machine beside it`);
    const original = machineOf(unitId, DEFAULT_LANG);
    if (!original)
      throw new ContentError(
        `The unit "${unitId}" has a Time Machine, but not in ${DEFAULT_LANG}, its original language`,
      );
    for (const { unit } of units.filter((each) => each.unit.id === unitId)) {
      const translation = machineOf(unitId, unit.lang);
      if (!translation)
        throw new ContentError(`The unit "${unitId}" is in ${unit.lang}, but its Time Machine is not`);
      if (translation === original) continue;
      const found = translationProblemsV5({ s3: original.timeMachine }, { s3: translation.timeMachine });
      if (found.length)
        throw new ContentError(
          `The Time Machine of "${unitId}" in ${unit.lang} is not a faithful translation:\n${found.map(({ path, code }) => `  ${path}: ${code}`).join('\n')}`,
        );
    }
  }
}

/**
 * A unit with a case has one in every language it is played in, and a translation of a case changes only its texts
 * (as for a unit). Otherwise a student in one language would get a different game, or none
 */
function assertPhoneCases(cases: PhoneCaseRecord[], units: UnitRecord[]): void {
  const caseOf = (unitId: string, lang: string) =>
    cases.find((found) => found.unitId === unitId && found.lang === lang);
  /* A unit played on the investigation page (a rich unit: its stage 1) cannot do without its case, in any language */
  for (const { unit } of units)
    if (unit.rich === true && !caseOf(unit.id, unit.lang))
      throw new ContentError(
        `The unit "${unit.id}" (${unit.lang}) is played on the phone investigation page, but has no phone case in ${unit.lang}`,
      );
  for (const { unitId } of cases) {
    const original = caseOf(unitId, DEFAULT_LANG);
    if (!original)
      throw new ContentError(
        `The unit "${unitId}" has a phone case, but not in ${DEFAULT_LANG}, its original language`,
      );
    for (const { unit } of units.filter((record) => record.unit.id === unitId)) {
      const translation = caseOf(unitId, unit.lang);
      if (!translation)
        throw new ContentError(`The unit "${unitId}" is in ${unit.lang}, but its phone case is not`);
      if (translation === original) continue;
      const found = translationProblemsV5({ s1: original.phoneCase }, { s1: translation.phoneCase });
      if (found.length)
        throw new ContentError(
          `The phone case of "${unitId}" in ${unit.lang} is not a faithful translation:\n${found.map(({ path, code }) => `  ${path}: ${code}`).join('\n')}`,
        );
    }
  }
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
