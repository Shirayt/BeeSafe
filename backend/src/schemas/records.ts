/**
 * zod schemas of the records in @beesafe/shared, for data the server reads from outside its code: the data
 * file, the content files, and later the database's rows. `satisfies` checks that each schema gives its type.
 */
import {
  BEE_NAME_MAX,
  BEE_SLOTS,
  WELCOME_STEPS,
  POST_KINDS,
  REACTION_KINDS,
  STAGES,
  STAGE_STATE_KEYS,
  type FeedPost,
  type FeedReaction,
  type JsonValue,
  type Player,
  type StageScore,
  type StageState,
} from '@beesafe/shared';
import { z } from 'zod';

export const dateTime = z.iso.datetime();
const day = z.iso.date();
const count = z.int().nonnegative();

export const jsonValue: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(jsonValue),
    z.record(z.string(), jsonValue),
  ]),
);

export const playerSchema = z.strictObject({
  id: z.string(),
  currentUnitId: z.string().nullable(),
  streak: count,
  lastVisit: day.nullable(),
  beeLook: z.partialRecord(z.enum(BEE_SLOTS), z.string()),
  beeChosen: z.boolean(),
  /* Players saved before these fields (a development data file) have neither */
  beeName: z.string().max(BEE_NAME_MAX).nullable().default(null),
  welcomeStep: z.enum(WELCOME_STEPS).nullable().default(null),
  allBeeItemsOpen: z.boolean(),
  allStagesOpen: z.boolean(),
  closetSeen: count,
  createdAt: dateTime,
}) satisfies z.ZodType<Player>;

export const stageNumber = z.union(STAGES.map(({ n }) => z.literal(n)));

export const stageScoreSchema = z.strictObject({
  playerId: z.string(),
  unitId: z.string(),
  stage: stageNumber,
  bestXp: count,
  updatedAt: dateTime,
}) satisfies z.ZodType<StageScore>;

export const stageStateSchema = z.strictObject({
  playerId: z.string(),
  unitId: z.string(),
  key: z.enum(STAGE_STATE_KEYS),
  value: jsonValue,
  updatedAt: dateTime,
}) satisfies z.ZodType<StageState>;

export const feedPostFields = {
  id: z.string(),
  kind: z.enum(POST_KINDS),
  unitId: z.string().nullable(),
  title: z.string(),
  summary: z.string(),
  authorName: z.string(),
  authorRole: z.string(),
  color: z.string(),
  grade: z.string(),
  tags: z.array(z.string()),
  classes: count,
  demoThanks: count,
  say: z.string().exactOptional(),
  peek: z.string().exactOptional(),
  gain: z.tuple([z.number(), z.number()]).exactOptional(),
  parts: z.array(z.string()).exactOptional(),
};

export const feedPostSchema = z.strictObject({
  ...feedPostFields,
  createdBy: z.string().nullable(),
  createdAt: dateTime,
}) satisfies z.ZodType<FeedPost>;

export const feedReactionSchema = z.strictObject({
  playerId: z.string(),
  postId: z.string(),
  kind: z.enum(REACTION_KINDS),
  createdAt: dateTime,
}) satisfies z.ZodType<FeedReaction>;
