import type { ClassInsightsTotals, InsightStage } from '@beesafe/shared';
import { expect, test } from 'vitest';
import {
  computeClassMetrics,
  type ClassMetricsInput,
  type MetricsScore,
  type MetricsState,
} from '../../src/insights/class-metrics.ts';
import type { ClassRulesInput } from '../../src/insights/class-rules.ts';
import { daysBetween, israelDay, weekStart } from '../../src/insights/israel-day.ts';

type UnitMetrics = ClassRulesInput['units'][number];
/** atStage, completed, stalled */
type Counts = readonly [number, number, number];

interface MetricsCase {
  name: string;
  input: ClassMetricsInput;
  expected: ClassRulesInput;
}

const STUDENT = 'student-1';
const OLD = '2026-03-10T10:00:00.000Z';
const ASSIGNED = '2026-03-01T08:00:00.000Z';
const STAGES: readonly InsightStage[] = [1, 2, 3, 4];

const score = (stage: number, updatedAt = OLD, unitId = 'stranger', playerId = STUDENT): MetricsScore => ({
  playerId,
  unitId,
  stage,
  updatedAt,
});
const state = (key: string, value: unknown): MetricsState => ({
  playerId: STUDENT,
  unitId: 'stranger',
  key,
  value,
  updatedAt: OLD,
});

interface Given {
  lastVisit?: string | null;
  joinedAt?: string;
  units?: ClassMetricsInput['units'];
  scores?: MetricsScore[];
  states?: MetricsState[];
}

/** A class of one student with one unit, and what the case changes in it */
const given = ({
  lastVisit = '2026-03-19',
  joinedAt = '2026-02-01T08:00:00.000Z',
  units = [{ unitId: 'stranger', assignedAt: ASSIGNED }],
  scores = [],
  states = [],
}: Given = {}): ClassMetricsInput => ({
  today: '2026-03-20',
  students: [{ playerId: STUDENT, lastVisit, joinedAt }],
  units,
  scores,
  states,
});

/** A unit's counts; one that is not given is 0 */
const unit = (
  stages: Partial<Record<InsightStage, Counts>> = {},
  changes: Partial<Omit<UnitMetrics, 'stages'>> = {},
): UnitMetrics => ({
  unitId: 'stranger',
  daysSinceAssigned: 19,
  finished: 0,
  awaitingSummary: 0,
  outOfOrder: 0,
  ...changes,
  stages: STAGES.map((stage) => {
    const [atStage, completed, stalled] = stages[stage] ?? [0, 0, 0];
    return { stage, atStage, completed, stalled };
  }),
});

const counted = (totals: Partial<ClassInsightsTotals>, ...units: UnitMetrics[]): ClassRulesInput => ({
  totals: { roster: 1, entered: 0, progressed: 0, inactive: 0, ...totals },
  units,
});

const PLAYED = { entered: 1, progressed: 1 };
/** Finished stage 1, and is at stage 2 */
const AT_STAGE_2 = { 1: [1, 1, 0], 2: [1, 0, 0] } as const;
const STALLED_AT_STAGE_2 = { 1: [1, 1, 0], 2: [1, 0, 1] } as const;

const CASES: readonly MetricsCase[] = [
  {
    name: '1. a student who never entered',
    input: given({ lastVisit: null }),
    expected: counted({}, unit()),
  },
  {
    name: '2. a student who entered and saved nothing',
    input: given(),
    expected: counted({ entered: 1 }, unit()),
  },
  {
    name: '3. stage 1 is done, and no progress since: stalled at stage 2',
    input: given({ scores: [score(1)] }),
    expected: counted(PLAYED, unit(STALLED_AT_STAGE_2)),
  },
  {
    name: '4. the last visit was 7 days ago: inactive, not stalled',
    input: given({ lastVisit: '2026-03-13', scores: [score(1)] }),
    expected: counted({ ...PLAYED, inactive: 1 }, unit(AT_STAGE_2)),
  },
  {
    name: '5. the last visit was 6 days ago: stalled',
    input: given({ lastVisit: '2026-03-14', scores: [score(1)] }),
    expected: counted(PLAYED, unit(STALLED_AT_STAGE_2)),
  },
  {
    name: '6. progress 6 days ago is not stalled',
    input: given({ scores: [score(1, '2026-03-14T10:00:00.000Z')] }),
    expected: counted(PLAYED, unit(AT_STAGE_2)),
  },
  {
    name: '7. progress 7 days ago is stalled',
    input: given({ scores: [score(1, '2026-03-13T10:00:00.000Z')] }),
    expected: counted(PLAYED, unit(STALLED_AT_STAGE_2)),
  },
  {
    name: '8. a score finishes stage 2, however many worlds were cleared',
    input: given({ scores: [score(1), score(2)], states: [state('worlds', 1)] }),
    expected: counted(PLAYED, unit({ 1: [1, 1, 0], 2: [1, 1, 0], 3: [1, 0, 1] })),
  },
  {
    name: '9. every world cleared and no score: awaiting the summary, not stalled',
    input: given({ scores: [score(1)], states: [state('worlds', 4)] }),
    expected: counted(PLAYED, unit(AT_STAGE_2, { awaitingSummary: 1 })),
  },
  {
    name: '10. worlds that are not a number are as if missing',
    input: given({ scores: [score(1)], states: [state('worlds', '4')] }),
    expected: counted(PLAYED, unit(STALLED_AT_STAGE_2)),
  },
  {
    name: '11. a stage was skipped: out of order, and at no stage',
    input: given({ scores: [score(1), score(3)] }),
    expected: counted(PLAYED, unit({}, { outOfOrder: 1 })),
  },
  {
    name: '12. progress in one assigned unit: stalled in none',
    input: given({
      units: [
        { unitId: 'stranger', assignedAt: ASSIGNED },
        { unitId: 'bully', assignedAt: ASSIGNED },
      ],
      scores: [score(1), score(1, '2026-03-18T10:00:00.000Z', 'bully')],
    }),
    expected: counted(PLAYED, unit(AT_STAGE_2), unit(AT_STAGE_2, { unitId: 'bully' })),
  },
  {
    name: '13. a score in a unit that is not assigned is not progress',
    input: given({ scores: [score(1, OLD, 'feed')] }),
    expected: counted({ entered: 1 }, unit()),
  },
  {
    name: '14. a student who joined 5 days ago is not stalled',
    input: given({ joinedAt: '2026-03-15T08:00:00.000Z', scores: [score(1)] }),
    expected: counted(PLAYED, unit(AT_STAGE_2)),
  },
  {
    name: '15. no one is stalled in a unit assigned 5 days ago',
    input: given({
      units: [{ unitId: 'stranger', assignedAt: '2026-03-15T08:00:00.000Z' }],
      scores: [score(1)],
    }),
    expected: counted(PLAYED, unit(AT_STAGE_2, { daysSinceAssigned: 5 })),
  },
  {
    name: '16. all four stages are done',
    input: given({ scores: [score(1), score(2), score(3), score(4)] }),
    expected: counted(
      PLAYED,
      unit({ 1: [1, 1, 0], 2: [1, 1, 0], 3: [1, 1, 0], 4: [1, 1, 0] }, { finished: 1 }),
    ),
  },
  {
    name: '17. a saved case board and no score: stalled at stage 1',
    input: given({ states: [state('case', { cards: [], links: [] })] }),
    expected: counted(PLAYED, unit({ 1: [1, 0, 1] })),
  },
  {
    name: '18. rows of a player who is not a student of the class are ignored',
    input: given({ scores: [score(1, OLD, 'stranger', 'someone-else')] }),
    expected: counted({ entered: 1 }, unit()),
  },
];

test.each(CASES)('$name', ({ input, expected }) => {
  expect(computeClassMetrics(input)).toEqual(expected);
});

test('the input is not changed', () => {
  for (const { input } of CASES) {
    const before = structuredClone(input);
    computeClassMetrics(input);
    expect(input).toEqual(before);
  }
});

test('a day is the one in Israel, in winter and in summer time', () => {
  expect(israelDay('2026-01-10T22:30:00Z')).toBe('2026-01-11');
  expect(israelDay('2026-07-10T21:30:00Z')).toBe('2026-07-11');
});

test.each([
  ['a Sunday', '2026-12-20', '2026-12-20'],
  ['the middle of the week', '2026-12-23', '2026-12-20'],
  ['a Saturday', '2026-12-26', '2026-12-20'],
  ['a week over the new year', '2027-01-01', '2026-12-27'],
])('a week starts on its Sunday: %s', (_name, day, sunday) => {
  expect(weekStart(day)).toBe(sunday);
});

test('days are counted by the calendar, also over a clock change', () => {
  expect(daysBetween('2026-03-26', '2026-03-28')).toBe(2);
});
