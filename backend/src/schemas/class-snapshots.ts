import { z } from 'zod';
import type { ClassWeeklySnapshot } from '../repositories/class-snapshots.repository.ts';
import { stageNumber } from './records.ts';

const count = z.int().nonnegative();
const noAction = z.literal('NONE');

const insightState = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('INSUFFICIENT_DATA'), action: noAction }),
  z.strictObject({ state: z.literal('LOW_ACCESS'), action: z.literal('COPY_REMINDER') }),
  z.strictObject({ state: z.literal('JUST_OPENED'), action: noAction }),
  z.strictObject({ state: z.literal('LOW_PROGRESS'), action: z.literal('ASSIGN_UNIT') }),
  z.strictObject({
    state: z.literal('STALLED_SAME_GAME'),
    action: z.literal('DEMONSTRATE_GAME'),
    stage: stageNumber,
  }),
  z.strictObject({
    state: z.literal('STALLED_IN_UNIT'),
    action: z.literal('PREPARE_LESSON'),
    unitId: z.string(),
    stage: stageNumber,
    comparison: z.enum(['clear_gap', 'small_gap', 'no_comparison']),
  }),
  z.strictObject({ state: z.literal('UNIT_DONE'), action: z.literal('WRAP_UP_DISCUSSION') }),
  z.strictObject({ state: z.literal('ON_TRACK'), action: noAction }),
]);

/** A class's weekly snapshot in the local data file */
export const classSnapshotSchema = z.strictObject({
  classId: z.uuid(),
  weekStart: z.iso.date(),
  rulesVersion: z.int().positive(),
  metrics: z.strictObject({
    totals: z.strictObject({ roster: count, entered: count, progressed: count, inactive: count }),
    units: z.array(
      z.strictObject({
        unitId: z.string(),
        finished: count,
        awaitingSummary: count,
        outOfOrder: count,
        stages: z.array(
          z.strictObject({ stage: stageNumber, atStage: count, completed: count, stalled: count }),
        ),
      }),
    ),
    primary: insightState,
  }),
}) satisfies z.ZodType<ClassWeeklySnapshot>;
