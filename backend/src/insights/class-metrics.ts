/**
 * Counts a class's progress for the class insight rules (class-rules.ts), from the rows its students saved. A pure
 * function: it reads no clock and no data of its own, and does not change its input. Its result has counts only.
 */
import type { InsightStage } from '@beesafe/shared';
import type { ClassRulesInput } from './class-rules.ts';
import { daysBetween, israelDay } from './israel-day.ts';
import { STALL_DAYS, WORLDS_TOTAL } from './rules-config.ts';

export interface MetricsStudent {
  playerId: string;
  /** YYYY-MM-DD */
  lastVisit: string | null;
  /** ISO 8601 */
  joinedAt: string;
}

export interface MetricsUnit {
  unitId: string;
  /** ISO 8601 */
  assignedAt: string;
}

export interface MetricsScore {
  playerId: string;
  unitId: string;
  stage: number;
  /** ISO 8601 */
  updatedAt: string;
}

export interface MetricsState {
  playerId: string;
  unitId: string;
  key: string;
  value: unknown;
  /** ISO 8601 */
  updatedAt: string;
}

export interface ClassMetricsInput {
  /** Today in Israel, YYYY-MM-DD */
  today: string;
  students: readonly MetricsStudent[];
  /** The units assigned to the class, and no others */
  units: readonly MetricsUnit[];
  /** May hold units that are not assigned: they count only as a sign that the student entered or was active */
  scores: readonly MetricsScore[];
  states: readonly MetricsState[];
}

const STAGES: readonly InsightStage[] = [1, 2, 3, 4];
/** The stage whose score is sent from its summary, after its worlds */
const WORLDS_STAGE: InsightStage = 2;
const WORLDS_KEY = 'worlds';

/** A score or a saved state of one student */
interface Row {
  unitId: string;
  /** Days since it was saved */
  age: number;
  /** The stage of a score; null for a saved state */
  scored: InsightStage | null;
  /** A saved state that says every world of stage 2 was cleared */
  allWorlds: boolean;
}

interface Student {
  rows: Row[];
  joinedAge: number;
  entered: boolean;
  /** Visited in the last STALL_DAYS days */
  visitedLately: boolean;
  /** Saved something in the last STALL_DAYS days, in an assigned unit */
  progressedLately: boolean;
  /** The same, in any unit */
  activeLately: boolean;
}

/** One student in one unit */
interface UnitProgress {
  /** The first stage without a score; null when all of them have one */
  currentStage: InsightStage | null;
  outOfOrder: boolean;
  inOrder: boolean;
  awaitingSummary: boolean;
  stalled: boolean;
}

const isRecent = (age: number): boolean => age < STALL_DAYS;

/** The rows of each player, without scores of stages that do not exist */
function rowsByPlayer({ scores, states }: ClassMetricsInput, age: (instant: string) => number) {
  const rows = new Map<string, Row[]>();
  const add = (playerId: string, row: Row) => {
    const saved = rows.get(playerId);
    if (saved) saved.push(row);
    else rows.set(playerId, [row]);
  };
  for (const { playerId, unitId, stage, updatedAt } of scores) {
    const scored = STAGES.find((known) => known === stage);
    if (scored) add(playerId, { unitId, age: age(updatedAt), scored, allWorlds: false });
  }
  for (const { playerId, unitId, key, value, updatedAt } of states)
    add(playerId, {
      unitId,
      age: age(updatedAt),
      scored: null,
      allWorlds: key === WORLDS_KEY && value === WORLDS_TOTAL,
    });
  return rows;
}

function progressIn(student: Student, unitId: string, assignedAge: number): UnitProgress {
  const rows = student.rows.filter((row) => row.unitId === unitId);
  const scored = new Set(rows.map((row) => row.scored));
  const currentStage = STAGES.find((stage) => !scored.has(stage)) ?? null;
  const outOfOrder =
    currentStage !== null && STAGES.some((stage) => stage > currentStage && scored.has(stage));
  const inOrder = rows.length > 0 && !outOfOrder;
  const awaitingSummary = inOrder && currentStage === WORLDS_STAGE && rows.some((row) => row.allWorlds);
  const idleDays = Math.min(assignedAge, student.joinedAge, ...rows.map((row) => row.age));
  const stalled =
    inOrder &&
    currentStage !== null &&
    !awaitingSummary &&
    idleDays >= STALL_DAYS &&
    student.visitedLately &&
    !student.progressedLately;
  return { currentStage, outOfOrder, inOrder, awaitingSummary, stalled };
}

export function computeClassMetrics(input: ClassMetricsInput): ClassRulesInput {
  const { today, units } = input;
  const age = (instant: string): number => daysBetween(israelDay(instant), today);
  const assigned = new Set(units.map(({ unitId }) => unitId));
  const saved = rowsByPlayer(input, age);

  const students = input.students.map(({ playerId, lastVisit, joinedAt }): Student => {
    const rows = saved.get(playerId) ?? [];
    return {
      rows,
      joinedAge: age(joinedAt),
      entered: lastVisit !== null || rows.length > 0,
      visitedLately: lastVisit !== null && isRecent(daysBetween(lastVisit, today)),
      progressedLately: rows.some((row) => assigned.has(row.unitId) && isRecent(row.age)),
      activeLately: rows.some((row) => isRecent(row.age)),
    };
  });

  const count = <T>(items: readonly T[], holds: (item: T) => boolean): number => items.filter(holds).length;
  return {
    totals: {
      roster: students.length,
      entered: count(students, ({ entered }) => entered),
      progressed: count(students, ({ rows }) => rows.some(({ unitId }) => assigned.has(unitId))),
      inactive: count(
        students,
        ({ entered, visitedLately, activeLately }) => entered && !visitedLately && !activeLately,
      ),
    },
    units: units.map(({ unitId, assignedAt }) => {
      const daysSinceAssigned = age(assignedAt);
      const progress = students.map((student) => progressIn(student, unitId, daysSinceAssigned));
      const inOrder = progress.filter((one) => one.inOrder);
      return {
        unitId,
        daysSinceAssigned,
        finished: count(progress, ({ currentStage }) => currentStage === null),
        awaitingSummary: count(progress, ({ awaitingSummary }) => awaitingSummary),
        outOfOrder: count(progress, ({ outOfOrder }) => outOfOrder),
        stages: STAGES.map((stage) => ({
          stage,
          atStage: count(inOrder, ({ currentStage }) => currentStage === null || currentStage >= stage),
          completed: count(inOrder, ({ currentStage }) => currentStage === null || currentStage > stage),
          stalled: count(inOrder, ({ currentStage, stalled }) => stalled && currentStage === stage),
        })),
      };
    }),
  };
}
