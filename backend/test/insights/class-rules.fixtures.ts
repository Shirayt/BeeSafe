// Sample classes for the class insight rules, each with the states it should get.
import type { ClassInsightState, ClassInsightsTotals, InsightStage, StalledComparison } from '@beesafe/shared';
import type { ClassRulesInput, ClassRulesResult } from '../../src/insights/class-rules.ts';

export interface ClassRulesCase {
  name: string;
  input: ClassRulesInput;
  expected: ClassRulesResult;
}

type Unit = ClassRulesInput['units'][number];
/** atStage, completed, stalled */
type Counts = readonly [number, number, number];

const STAGES: readonly InsightStage[] = [1, 2, 3, 4];

const totals = (roster: number, entered: number, progressed: number, inactive = 0): ClassInsightsTotals => ({
  roster,
  entered,
  progressed,
  inactive,
});

const BASE = totals(28, 24, 20, 3);

/** A unit with these stages; a stage or a count that is not given is 0 */
const unit = (
  unitId: string,
  daysSinceAssigned: number,
  stages: Partial<Record<InsightStage, Counts>> = {},
  finished = 0,
): Unit => ({
  unitId,
  daysSinceAssigned,
  finished,
  awaitingSummary: 0,
  outOfOrder: 0,
  stages: STAGES.map((stage) => {
    const [atStage, completed, stalled] = stages[stage] ?? [0, 0, 0];
    return { stage, atStage, completed, stalled };
  }),
});

const only = (primary: ClassInsightState): ClassRulesResult => ({ primary, secondary: [] });

const INSUFFICIENT_DATA: ClassInsightState = { state: 'INSUFFICIENT_DATA', action: 'NONE' };
const LOW_ACCESS: ClassInsightState = { state: 'LOW_ACCESS', action: 'COPY_REMINDER' };
const JUST_OPENED: ClassInsightState = { state: 'JUST_OPENED', action: 'NONE' };
const LOW_PROGRESS: ClassInsightState = { state: 'LOW_PROGRESS', action: 'ASSIGN_UNIT' };
const UNIT_DONE: ClassInsightState = { state: 'UNIT_DONE', action: 'WRAP_UP_DISCUSSION' };
const ON_TRACK: ClassInsightState = { state: 'ON_TRACK', action: 'NONE' };
const sameGame = (stage: InsightStage): ClassInsightState => ({
  state: 'STALLED_SAME_GAME',
  action: 'DEMONSTRATE_GAME',
  stage,
});
const inUnit = (unitId: string, stage: InsightStage, comparison: StalledComparison): ClassInsightState => ({
  state: 'STALLED_IN_UNIT',
  action: 'PREPARE_LESSON',
  unitId,
  stage,
  comparison,
});

export const CLASS_RULES_CASES: readonly ClassRulesCase[] = [
  {
    name: '1. a class of 9 is too small to say anything about',
    input: { totals: totals(9, 9, 9), units: [unit('stranger', 14, { 2: [9, 0, 9] })] },
    expected: only(INSUFFICIENT_DATA),
  },
  {
    name: '2. a class of 10 is enough, and half of a stage stalled is flagged',
    input: { totals: totals(10, 10, 10), units: [unit('stranger', 14, { 2: [10, 5, 5] })] },
    expected: only(inUnit('stranger', 2, 'no_comparison')),
  },
  {
    name: '3. just under half of a stage stalled is not flagged',
    input: { totals: totals(100, 100, 100), units: [unit('stranger', 14, { 2: [100, 51, 49] })] },
    expected: only(ON_TRACK),
  },
  {
    name: '4. a stage with 9 students is not measured',
    input: { totals: BASE, units: [unit('stranger', 14, { 2: [9, 0, 9] })] },
    expected: only(ON_TRACK),
  },
  {
    name: '5. under 70% entered, on the day the unit becomes mature',
    input: { totals: totals(20, 13, 10), units: [unit('stranger', 7)] },
    expected: only(LOW_ACCESS),
  },
  {
    name: '6. exactly 70% entered is enough',
    input: { totals: totals(20, 14, 10), units: [unit('stranger', 7)] },
    expected: only(ON_TRACK),
  },
  {
    name: '7. a unit of 6 days is new, whatever the counts',
    input: { totals: totals(20, 5, 2), units: [unit('stranger', 6)] },
    expected: only(JUST_OPENED),
  },
  {
    name: '8. a class with no units',
    input: { totals: totals(28, 24, 0), units: [] },
    expected: only(LOW_PROGRESS),
  },
  {
    name: '9. under half of those who entered progressed',
    input: { totals: totals(28, 24, 11), units: [unit('stranger', 14)] },
    expected: only(LOW_PROGRESS),
  },
  {
    name: '10. exactly half of those who entered progressed',
    input: { totals: totals(28, 24, 12), units: [unit('stranger', 14)] },
    expected: only(ON_TRACK),
  },
  {
    name: '11. the same stage is flagged in every measured unit',
    input: {
      totals: BASE,
      units: [unit('stranger', 14, { 2: [20, 8, 12] }), unit('bully', 14, { 2: [20, 9, 11] })],
    },
    expected: only(sameGame(2)),
  },
  {
    name: '12. a stage is flagged in one unit and far from the other',
    input: {
      totals: BASE,
      units: [unit('stranger', 14, { 2: [20, 6, 12] }), unit('bully', 14, { 2: [20, 17, 2] })],
    },
    expected: only(inUnit('stranger', 2, 'clear_gap')),
  },
  {
    name: '13. a gap of exactly 0.25 is clear',
    input: {
      totals: BASE,
      units: [unit('stranger', 14, { 2: [20, 8, 12] }), unit('bully', 14, { 2: [20, 13, 7] })],
    },
    expected: only(inUnit('stranger', 2, 'clear_gap')),
  },
  {
    name: '14. a gap of 0.2 is small',
    input: {
      totals: BASE,
      units: [unit('stranger', 14, { 2: [20, 8, 12] }), unit('bully', 14, { 2: [20, 12, 8] })],
    },
    expected: only(inUnit('stranger', 2, 'small_gap')),
  },
  {
    name: '15. two of three units are flagged: the highest rate, against the mean of the others',
    input: {
      totals: BASE,
      units: [
        unit('stranger', 14, { 2: [20, 8, 12] }),
        unit('bully', 14, { 2: [20, 10, 10] }),
        unit('feed', 14, { 2: [20, 18, 2] }),
      ],
    },
    expected: only(inUnit('stranger', 2, 'clear_gap')),
  },
  {
    name: '16. of two units with the same rate, the one assigned earlier',
    input: {
      totals: BASE,
      units: [
        unit('stranger', 10, { 2: [20, 8, 12] }),
        unit('bully', 14, { 2: [20, 8, 12] }),
        unit('feed', 14, { 2: [20, 20, 0] }),
      ],
    },
    expected: only(inUnit('bully', 2, 'clear_gap')),
  },
  {
    name: '17. a new unit is not measured beside a mature one',
    input: {
      totals: BASE,
      units: [unit('stranger', 6, { 2: [20, 8, 12] }), unit('bully', 14, { 2: [20, 18, 2] })],
    },
    expected: only(ON_TRACK),
  },
  {
    name: '18. exactly 70% of the class finished the unit',
    input: { totals: totals(20, 20, 20), units: [unit('stranger', 21, {}, 14)] },
    expected: only(UNIT_DONE),
  },
  {
    name: '19. one of two units is not finished by enough students',
    input: {
      totals: totals(20, 20, 20),
      units: [unit('stranger', 21, {}, 14), unit('bully', 21, {}, 13)],
    },
    expected: only(ON_TRACK),
  },
  {
    name: '20. three states hold: the first is primary and the others are secondary, in order',
    input: { totals: totals(40, 27, 13), units: [unit('stranger', 14, { 1: [12, 5, 7] })] },
    expected: { primary: LOW_ACCESS, secondary: [LOW_PROGRESS, inUnit('stranger', 1, 'no_comparison')] },
  },
  {
    name: '21. a school break: many inactive students and none stalled',
    input: { totals: totals(28, 24, 20, 24), units: [unit('stranger', 14, { 2: [20, 8, 0] })] },
    expected: only(ON_TRACK),
  },
];
