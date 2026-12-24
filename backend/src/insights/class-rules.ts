/**
 * What the counts of a class say to its teacher: one main state, and up to CLASS_RULES.maxSecondary more. A pure
 * function: it reads no clock and no data of its own, and does not change its input.
 */
import type {
  ClassInsightState,
  ClassInsightsTotals,
  InsightStage,
  StalledComparison,
  UnitInsight,
} from '@beesafe/shared';
import { CLASS_RULES } from './rules-config.ts';

export interface ClassRulesInput {
  totals: ClassInsightsTotals;
  /** The class's assigned units. `daysSinceAssigned` is in calendar days */
  units: (UnitInsight & { daysSinceAssigned: number })[];
}

export interface ClassRulesResult {
  primary: ClassInsightState;
  secondary: ClassInsightState[];
}

/** A stage of a mature unit with enough students in it to say something about */
interface MeasuredStage {
  unitId: string;
  daysSinceAssigned: number;
  stage: InsightStage;
  stalledRate: number;
}

/** For rounding only: 0.60 - 0.35 counts as 0.25 */
const ROUNDING = 1e-9;

const rate = (a: number, b: number): number => (b === 0 ? 0 : a / b);

const mean = (values: readonly number[]): number =>
  rate(
    values.reduce((sum, value) => sum + value, 0),
    values.length,
  );

const isFlagged = ({ stalledRate }: MeasuredStage): boolean => stalledRate >= CLASS_RULES.stalledRate;

function measuredStages(units: ClassRulesInput['units']): MeasuredStage[] {
  return units.flatMap(({ unitId, daysSinceAssigned, stages }) =>
    stages
      .filter(({ atStage }) => atStage >= CLASS_RULES.minStudents)
      .map(({ stage, atStage, stalled }) => ({
        unitId,
        daysSinceAssigned,
        stage,
        stalledRate: rate(stalled, atStage),
      })),
  );
}

/** The stage where students stall in every unit that can be measured, when there is more than one such unit */
function stalledSameGame(measured: readonly MeasuredStage[]): ClassInsightState | null {
  const [worst] = [...new Set(measured.map(({ stage }) => stage))]
    .map((stage) => ({ stage, group: measured.filter((other) => other.stage === stage) }))
    .filter(({ group }) => group.length > 1 && group.every(isFlagged))
    .map(({ stage, group }) => ({ stage, meanRate: mean(group.map(({ stalledRate }) => stalledRate)) }))
    .sort((a, b) => b.meanRate - a.meanRate || a.stage - b.stage);
  return worst ? { state: 'STALLED_SAME_GAME', action: 'DEMONSTRATE_GAME', stage: worst.stage } : null;
}

function compareWithOthers(worst: MeasuredStage, measured: readonly MeasuredStage[]): StalledComparison {
  const others = measured.filter((other) => other !== worst && other.stage === worst.stage);
  if (others.length === 0) return 'no_comparison';
  const gap = worst.stalledRate - mean(others.map(({ stalledRate }) => stalledRate));
  return gap >= CLASS_RULES.clearGap - ROUNDING ? 'clear_gap' : 'small_gap';
}

/** The stage of one unit where the largest share of its students stall */
function stalledInUnit(measured: readonly MeasuredStage[]): ClassInsightState | null {
  const [worst] = measured
    .filter(isFlagged)
    .sort(
      (a, b) =>
        b.stalledRate - a.stalledRate ||
        b.daysSinceAssigned - a.daysSinceAssigned ||
        a.stage - b.stage ||
        (a.unitId < b.unitId ? -1 : 1),
    );
  if (!worst) return null;
  return {
    state: 'STALLED_IN_UNIT',
    action: 'PREPARE_LESSON',
    unitId: worst.unitId,
    stage: worst.stage,
    comparison: compareWithOthers(worst, measured),
  };
}

/** The states that hold, in their order of priority: the first is the main one, and the next ones are secondary */
export function evaluateClassRules({ totals, units }: ClassRulesInput): ClassRulesResult {
  const { roster, entered, progressed } = totals;
  if (roster < CLASS_RULES.minStudents)
    return { primary: { state: 'INSUFFICIENT_DATA', action: 'NONE' }, secondary: [] };

  const mature = units.filter(({ daysSinceAssigned }) => daysSinceAssigned >= CLASS_RULES.newUnitDays);
  /* Low access needs a mature unit, so it cannot hold here and lose its priority */
  if (units.length > 0 && mature.length === 0)
    return { primary: { state: 'JUST_OPENED', action: 'NONE' }, secondary: [] };

  const states: ClassInsightState[] = [];
  if (mature.length > 0 && rate(entered, roster) < CLASS_RULES.minEnteredRate)
    states.push({ state: 'LOW_ACCESS', action: 'COPY_REMINDER' });
  if (units.length === 0 || rate(progressed, entered) < CLASS_RULES.minProgressedRate)
    states.push({ state: 'LOW_PROGRESS', action: 'ASSIGN_UNIT' });

  const measured = measuredStages(mature);
  const stalled = stalledSameGame(measured) ?? stalledInUnit(measured);
  if (stalled) states.push(stalled);

  if (
    mature.length > 0 &&
    mature.every(({ finished }) => rate(finished, roster) >= CLASS_RULES.finishedRate)
  )
    states.push({ state: 'UNIT_DONE', action: 'WRAP_UP_DISCUSSION' });

  const [primary, ...others] = states;
  if (!primary) return { primary: { state: 'ON_TRACK', action: 'NONE' }, secondary: [] };
  return { primary, secondary: others.slice(0, CLASS_RULES.maxSecondary) };
}
