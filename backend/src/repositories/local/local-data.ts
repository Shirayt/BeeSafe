/**
 * Everything the local stores keep: one list per collection, in the shape of the database tables to come
 * (docs/architecture.md, "Data model"). The file store saves it as JSON, so it is checked with zod when read.
 *
 * The ready-made units and the sample feed posts are not here: they come from the content files
 * (backend/content/, read by src/content/), so a change in the content shows without resetting the data.
 */
import {
  isRecord,
  type FeedPost,
  type FeedReaction,
  type JsonRecord,
  type Player,
  type StageScore,
  type StageState,
} from '@beesafe/shared';
import { z } from 'zod';
import { classLessonSchema } from '../../schemas/class-lessons.ts';
import { classSnapshotSchema } from '../../schemas/class-snapshots.ts';
import { educationFields } from '../../schemas/education.ts';
import {
  dateTime,
  feedPostSchema,
  feedReactionSchema,
  playerSchema,
  stageScoreSchema,
  stageStateSchema,
} from '../../schemas/records.ts';
import type { ClassLesson } from '../class-lessons.repository.ts';
import type { ClassWeeklySnapshot } from '../class-snapshots.repository.ts';
import type { Account } from '../education.ts';
import { validEducation } from './education-integrity.ts';

/** A saved unit row. The units repository validates its JSON against the current unit template when reading it. */
export interface UnitRow {
  id: string;
  unit: JsonRecord;
  createdBy: string;
  createdAt: string;
  document?:
    | {
        updatedAt: string;
        revision: string;
        source: 'teacher' | 'ai';
        status: 'draft' | 'review' | 'approved';
      }
    | undefined;
}

export interface LocalData extends z.infer<z.ZodObject<typeof educationFields>> {
  /** The version of this shape. Raise it, with a way to read the old shape, when the shape changes */
  format: 4;
  players: Player[];
  units: UnitRow[];
  stageScores: StageScore[];
  stageState: StageState[];
  /** The posts players published; the sample posts are in the content files */
  feedPosts: FeedPost[];
  feedReactions: FeedReaction[];
  classSnapshots: ClassWeeklySnapshot[];
  classLessons: ClassLesson[];
}

export const emptyData = (): LocalData => ({
  format: 4,
  accounts: [],
  identities: [],
  organizations: [],
  classes: [],
  memberships: [],
  assignments: [],
  players: [],
  units: [],
  stageScores: [],
  stageState: [],
  feedPosts: [],
  feedReactions: [],
  classSnapshots: [],
  classLessons: [],
});

const unitRowSchema = z.strictObject({
  id: z.string(),
  unit: z.record(z.string(), z.unknown()),
  createdBy: z.string(),
  createdAt: dateTime,
  document: z
    .strictObject({
      updatedAt: dateTime,
      revision: z.string(),
      source: z.enum(['teacher', 'ai']),
      status: z.enum(['draft', 'review', 'approved']),
    })
    .optional(),
}) satisfies z.ZodType<UnitRow>;

const format2Schema = z.strictObject({
  format: z.literal(2),
  players: z.array(playerSchema),
  units: z.array(unitRowSchema),
  stageScores: z.array(stageScoreSchema),
  stageState: z.array(stageStateSchema),
  feedPosts: z.array(feedPostSchema),
  feedReactions: z.array(feedReactionSchema),
});

/** As the table's keys: a snapshot's class exists, and has one snapshot a week */
const validSnapshots = ({ classes, classSnapshots }: LocalData): boolean => {
  const ids = new Set(classes.map(({ id }) => id));
  const weeks = new Set(classSnapshots.map(({ classId, weekStart }) => `${classId}:${weekStart}`));
  return weeks.size === classSnapshots.length && classSnapshots.every(({ classId }) => ids.has(classId));
};

/** As the table's keys: a lesson's class exists, and its ID is its own. Its unit is not checked: ready units are not here */
const validLessons = ({ classes, classLessons }: LocalData): boolean => {
  const classIds = new Set(classes.map(({ id }) => id));
  const ids = new Set(classLessons.map(({ id }) => id));
  return ids.size === classLessons.length && classLessons.every(({ classId }) => classIds.has(classId));
};

export const localDataSchema = format2Schema
  .extend({
    format: z.literal(4),
    ...educationFields,
    classSnapshots: z.array(classSnapshotSchema),
    classLessons: z.array(classLessonSchema),
  })
  .refine(validEducation, 'Invalid education references or duplicate records')
  .refine(validSnapshots, 'Invalid class snapshot references or duplicate records')
  .refine(
    validLessons,
    'Invalid class lesson references or duplicate records',
  ) satisfies z.ZodType<LocalData>;

export function inactiveAccount(player: Player): Account {
  return {
    playerId: player.id,
    authUserId: null,
    displayName: null,
    role: null,
    addressForm: null,
    isActive: false,
    updatedAt: player.createdAt,
  };
}

/* The stage that was removed when the file went from format 1 to 2 (2026-12-16): the memory game */
const REMOVED_STAGE = 5;

/**
 * Reads a file saved in an older format as the current one. Format 1 → 2: the scores of stage 5, the memory game,
 * are dropped, since there is no such stage any more. Anything that is not a format 1 file is returned as it is,
 * and the check reports what is wrong with it
 */
function upgradeStages(json: unknown): unknown {
  if (!isRecord(json) || json.format !== 1) return json;
  const { stageScores } = json;
  return {
    ...json,
    format: 2,
    stageScores: Array.isArray(stageScores)
      ? stageScores.filter((score) => !(isRecord(score) && score.stage === REMOVED_STAGE))
      : stageScores,
  };
}

/**
 * Format 3 → 4 (2026-12-19): every class has an owner, its one active member who is a teacher, as the database
 * migration fills it. A class with none or several stops the upgrade: an owner is never picked
 */
function addClassOwners(json: unknown): unknown {
  if (!isRecord(json) || json.format !== 3) return json;
  const { accounts, classes, memberships } = json;
  if (!Array.isArray(accounts) || !Array.isArray(classes) || !Array.isArray(memberships)) return json;
  const teachers = new Set(
    accounts.filter(isRecord).flatMap((row) => (row.role === 'teacher' ? [row.playerId] : [])),
  );
  const unclear: string[] = [];
  const owned = classes.map((classroom: unknown) => {
    if (!isRecord(classroom)) return classroom;
    const owners = memberships
      .filter(isRecord)
      .filter((row) => row.classId === classroom.id && row.leftAt === null && teachers.has(row.playerId));
    if (owners.length !== 1)
      unclear.push(`${JSON.stringify(classroom.id)} (${String(owners.length)} teachers)`);
    return { ...classroom, ownerId: owners[0]?.playerId };
  });
  if (unclear.length)
    throw new InvalidDataError(`Each class needs exactly one active teacher: ${unclear.join(', ')}`);
  return { ...json, format: 4, classes: owned };
}

/** Validate the old shape before adding collections so unknown fields cannot be silently overwritten. */
function addEducation(json: unknown): unknown {
  const old = upgradeStages(json);
  if (!isRecord(old) || old.format !== 2) return old;
  const parsed = format2Schema.safeParse(old);
  if (!parsed.success)
    throw new InvalidDataError(
      'Legacy file is not in the shape the store keeps: ' + z.prettifyError(parsed.error),
    );
  return { ...emptyData(), ...parsed.data, format: 3, accounts: parsed.data.players.map(inactiveAccount) };
}

/** A format 4 file saved before the class snapshots (2026-12-23) has none. Its format stays 4: nothing else changed */
function addClassSnapshots(json: unknown): unknown {
  if (!isRecord(json) || json.format !== 4 || 'classSnapshots' in json) return json;
  return { ...json, classSnapshots: [] };
}

/** A format 4 file saved before the class lessons (2026-12-23) has none, in the same way */
function addClassLessons(json: unknown): unknown {
  if (!isRecord(json) || json.format !== 4 || 'classLessons' in json) return json;
  return { ...json, classLessons: [] };
}

/** The sections of a lesson saved before the fixed texts (2026-12-23) have none, in the same way */
function addFixedTexts(json: unknown): unknown {
  if (!isRecord(json) || !Array.isArray(json.classLessons)) return json;
  const withFixedText = (section: unknown): unknown =>
    isRecord(section) && !('fixedText' in section) ? { ...section, fixedText: null } : section;
  const classLessons = json.classLessons.map((lesson: unknown) =>
    isRecord(lesson) && Array.isArray(lesson.generated)
      ? { ...lesson, generated: lesson.generated.map(withFixedText) }
      : lesson,
  );
  return { ...json, classLessons };
}

/** An older file as the current format, one version at a time */
export function upgradeData(json: unknown): unknown {
  return addFixedTexts(addClassLessons(addClassSnapshots(addClassOwners(addEducation(json)))));
}

/** Data that is not in the shape of LocalData, so it is never saved, and never read as if it were */
export class InvalidDataError extends Error {
  override name = 'InvalidDataError';
}

/**
 * Throws InvalidDataError when data is not in the shape of LocalData. The stores run it before every save, so
 * a bug in a repository fails its request instead of writing a file the server can no longer open
 */
export function assertValidData(data: unknown, what = 'The data'): asserts data is LocalData {
  const parsed = localDataSchema.safeParse(data);
  if (!parsed.success)
    throw new InvalidDataError(
      `${what} is not in the shape the store keeps:\n${z.prettifyError(parsed.error)}`,
      {
        cause: parsed.error,
      },
    );
}
