/**
 * The zod schemas of what the endpoints take: path parameters, queries and bodies. `satisfies` checks each one
 * against its type in @beesafe/shared (src/api/), which the client uses, so the two cannot drift. Controllers
 * check a request with them through parseRequest().
 */
import {
  BEE_NAME_MAX,
  BEE_SLOTS,
  WELCOME_STEPS,
  GENERATION_AGE_GROUPS,
  GENERATION_LANGS,
  GENERATION_LIMITS,
  CHAT_SPEAKERS,
  LESSON_DURATIONS,
  LESSON_REQUEST_MAX,
  QUEENB_CHAT_LIMITS,
  STAGE_STATE_KEYS,
  type AssignClassUnitRequest,
  type ClassLessonsQuery,
  type CreateClassLessonRequest,
  type EditClassLessonRequest,
  type LessonAvailabilityQuery,
  type ListUnitsQuery,
  type LoginRequest,
  type PublishPostRequest,
  type PublishUnitRequest,
  type QueenbChatRequest,
  type RecordVisitRequest,
  type RewriteClassLessonRequest,
  type SaveScoreRequest,
  type SaveStageStateRequest,
  type SetAddressFormRequest,
  type UpdatePlayerRequest,
} from '@beesafe/shared';
import { z } from 'zod';
import { holdsPersonalDetail } from '../generation/policy.ts';
import { holdsForbiddenDetail } from '../lessons/adaptation-check.ts';
import { LESSON_LANGS } from '../lessons/base-lesson.ts';
import { jsonValue, stageNumber } from './records.ts';

/* An ID in a path or a body, as it is: made by the server (a UUID) or written in the content (`bully`) */
const id = z.string().min(1).max(100);
/* A short text a person wrote, such as a name */
const shortText = z.string().trim().min(1).max(100);

/* ===== Path parameters ===== */

export const classParams = z.object({ classId: z.uuid() });
export const assignClassUnitBody = z.strictObject({ unitId: id }) satisfies z.ZodType<AssignClassUnitRequest>;

export const unitParams = z.object({ unitId: id });
export const scoreParams = z.object({ unitId: id, stage: z.coerce.number().pipe(stageNumber) });
export const stageStateParams = z.object({ unitId: id, key: z.enum(STAGE_STATE_KEYS) });
export const postParams = z.object({ postId: id });

/* ===== Login ===== */

export const loginBody = z.strictObject({
  /* Nine digits as text, so leading zeros stay. The check digit is not checked: the demo's numbers have a wrong
     one on purpose, so they belong to nobody */
  idNumber: z.string().regex(/^[0-9]{9}$/),
  password: z.string().min(1).max(1024),
}) satisfies z.ZodType<LoginRequest>;

export const addressFormBody = z.strictObject({
  addressForm: z.enum(['feminine', 'masculine', 'neutral']),
}) satisfies z.ZodType<SetAddressFormRequest>;

/* ===== Units ===== */

/* A language tag as in BCP 47, such as he or en-XA */
const languageTag = z.string().regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/);

export const listUnitsQuery = z.object({
  lang: languageTag.exactOptional(),
}) satisfies z.ZodType<ListUnitsQuery>;

/* ?lang= on one unit, the feed and the teacher's classes: the same language tag */
export const langQuery = listUnitsQuery;

/* The unit itself is checked by the unit template (UnitsService.create), which says what is wrong at each field */
/* A draft to check: anything, since what is wrong with it is what the check answers */
export const validateUnitBody = z.object({
  unit: z.unknown().refine((value) => value !== undefined, 'Required'),
});

/* Editing a version 5 unit (PUT /api/units/:unitId): the whole new document, and the revision it was edited from */
export const updateUnitBody = z.object({
  unit: z.unknown().refine((value) => value !== undefined, 'Required'),
  revision: z.string().min(1).max(100),
});

/* Publishing a version 5 unit (POST /api/units/:unitId/publish): the revision the page holds */
export const publishUnitBody = z.strictObject({
  revision: z.string().min(1).max(100),
}) satisfies z.ZodType<PublishUnitRequest>;

export const createUnitBody = z.object({ unit: z.record(z.string(), z.unknown()) });

/* ===== The player ===== */

export const updatePlayerBody = z.strictObject({
  currentUnitId: id.nullable().exactOptional(),
  beeLook: z.partialRecord(z.enum(BEE_SLOTS), id.nullable()).exactOptional(),
  beeChosen: z.boolean().exactOptional(),
  /* A name, not a way to reach someone: no web address, long number, email or handle, and no control characters */
  beeName: z
    .string()
    .trim()
    .min(1)
    .max(BEE_NAME_MAX)
    .regex(/^[^\p{Cc}]+$/u)
    .refine((text) => !holdsPersonalDetail(text), 'No web addresses or long numbers')
    .nullable()
    .exactOptional(),
  welcomeStep: z.enum(WELCOME_STEPS).nullable().exactOptional(),
  allBeeItemsOpen: z.boolean().exactOptional(),
  allStagesOpen: z.boolean().exactOptional(),
  closetSeen: z.int().nonnegative().max(10_000).exactOptional(),
}) satisfies z.ZodType<UpdatePlayerRequest>;

export const recordVisitBody = z.strictObject({
  today: z.iso.date(),
}) satisfies z.ZodType<RecordVisitRequest>;

/* ===== Progress ===== */

export const saveScoreBody = z.strictObject({
  xp: z.int().nonnegative().max(1_000_000),
}) satisfies z.ZodType<SaveScoreRequest>;

export const saveStageStateBody = z.strictObject({
  value: jsonValue,
  /* Any marker, or none, reaches the service: one that is not the server's own means a page built for other units, so
     it is refused with 409 client_outdated, not 400 (docs/phone-catalog.md, section 20, B8) */
  units: z.unknown().optional(),
}) satisfies z.ZodType<Omit<SaveStageStateRequest, 'units'> & { units?: unknown }>;

/* ===== The feed ===== */

export const publishPostBody = z.strictObject({
  unitId: id,
  say: z.string().trim().max(500).exactOptional(),
  classes: z.int().min(1).max(1000).exactOptional(),
  authorName: shortText,
  authorRole: shortText,
  grade: shortText,
}) satisfies z.ZodType<PublishPostRequest>;

/* Asking for a draft (POST /api/units/generate). What the teacher writes goes to the provider, so no address or long number
   (a phone, an ID) may be in it, and a control character is not text */
const noDetail = (text: string) => !holdsPersonalDetail(text);
/* Tab, new line and carriage return are text; the other control characters are not */
const isControl = (text: string): boolean => {
  for (let at = 0; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    if ((code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 127) return true;
  }
  return false;
};
const wish = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((text) => !isControl(text), 'Control characters are not text')
    .refine(noDetail, 'No web addresses or long numbers');
export const generateUnitBody = z.strictObject({
  topic: wish(GENERATION_LIMITS.topic.max).pipe(z.string().min(GENERATION_LIMITS.topic.min)),
  ageGroup: z.enum(GENERATION_AGE_GROUPS),
  lang: z.enum(GENERATION_LANGS),
  instructions: wish(GENERATION_LIMITS.instructions).optional(),
  objectives: z
    .array(wish(GENERATION_LIMITS.objectives.length).pipe(z.string().min(1)))
    .max(GENERATION_LIMITS.objectives.count)
    .optional(),
});

/* ===== The lessons of a class ===== */

export const classLessonParams = z.object({ classId: z.uuid(), lessonId: id });

export const classLessonsQuery = z.strictObject({
  unitId: id,
  lang: z.enum(LESSON_LANGS),
}) satisfies z.ZodType<ClassLessonsQuery>;

const lessonLength = z.literal(LESSON_DURATIONS);
const lessonRevision = z.int().positive();
/* The problem never repeats the request. A blank one is none */
const lessonRequest = z
  .string()
  .trim()
  .max(LESSON_REQUEST_MAX)
  .refine((text) => !holdsForbiddenDetail(text), {
    error: 'The request must not hold an email, a link or a long number',
  })
  .nullable()
  .transform((text) => (text === '' ? null : text));

export const lessonAvailabilityQuery = z.strictObject({
  lang: z.enum(LESSON_LANGS),
}) satisfies z.ZodType<LessonAvailabilityQuery>;

export const createClassLessonBody = z.strictObject({
  unitId: id,
  lang: z.enum(LESSON_LANGS),
  duration: lessonLength,
  ageGroup: z.enum(GENERATION_AGE_GROUPS),
  focusStage: stageNumber.nullable(),
  request: lessonRequest,
}) satisfies z.ZodType<CreateClassLessonRequest>;

/* Which sections may be edited, and with what text, is checked by ClassLessonsService: it knows the lesson */
export const editClassLessonBody = z.strictObject({
  revision: lessonRevision,
  texts: z.record(z.string(), z.string()),
}) satisfies z.ZodType<EditClassLessonRequest>;

export const rewriteClassLessonBody = z.strictObject({
  revision: lessonRevision,
  request: lessonRequest,
}) satisfies z.ZodType<RewriteClassLessonRequest>;

/* ===== QueenB ===== */

/* A message of the chat, without the spaces around it */
const chatText = (max: number) => z.string().trim().min(1).max(max);

export const queenbChatBody = z.strictObject({
  message: chatText(QUEENB_CHAT_LIMITS.message),
  history: z
    .array(z.strictObject({ from: z.enum(CHAT_SPEAKERS), text: chatText(QUEENB_CHAT_LIMITS.reply) }))
    .max(QUEENB_CHAT_LIMITS.history)
    .exactOptional(),
  lang: languageTag,
  place: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('map') }),
    z.strictObject({ kind: z.literal('closet') }),
    z.strictObject({ kind: z.literal('stage'), stage: stageNumber, unitId: id }),
  ]),
}) satisfies z.ZodType<QueenbChatRequest>;
