/**
 * Everything the local stores keep: one list per collection, in the shape of the database tables to come
 * (docs/fullstack-plan.md, "Data model"). The file store saves it as JSON, so it is checked with zod when read.
 *
 * The ready-made units and the sample feed posts are not here: they come from the content files
 * (backend/content/, read by src/content/), so a change in the content shows without resetting the data.
 */
import type { FeedPost, FeedReaction, JsonRecord, Player, StageScore, StageState } from '@beesafe/shared';
import { z } from 'zod';
import {
  dateTime,
  feedPostSchema,
  feedReactionSchema,
  playerSchema,
  stageScoreSchema,
  stageStateSchema,
} from '../../schemas/records.ts';
/** A unit as saved. Its content is read as plain JSON: the units repository upgrades and checks it */
export interface UnitRow {
  id: string;
  unit: JsonRecord;
  createdBy: string;
  createdAt: string;
}

export interface LocalData {
  /** The version of this shape. Raise it, with a way to read the old shape, when the shape changes */
  format: 1;
  players: Player[];
  units: UnitRow[];
  stageScores: StageScore[];
  stageState: StageState[];
  /** The posts players published; the sample posts are in the content files */
  feedPosts: FeedPost[];
  feedReactions: FeedReaction[];
}

export const emptyData = (): LocalData => ({
  format: 1,
  players: [],
  units: [],
  stageScores: [],
  stageState: [],
  feedPosts: [],
  feedReactions: [],
});

const unitRowSchema = z.strictObject({
  id: z.string(),
  unit: z.record(z.string(), z.unknown()),
  createdBy: z.string(),
  createdAt: dateTime,
}) satisfies z.ZodType<UnitRow>;

export const localDataSchema = z.strictObject({
  format: z.literal(1),
  players: z.array(playerSchema),
  units: z.array(unitRowSchema),
  stageScores: z.array(stageScoreSchema),
  stageState: z.array(stageStateSchema),
  feedPosts: z.array(feedPostSchema),
  feedReactions: z.array(feedReactionSchema),
}) satisfies z.ZodType<LocalData>;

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
