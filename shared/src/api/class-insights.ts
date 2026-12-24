/** The stages of a unit, as the class insights count them */
export type InsightStage = 1 | 2 | 3 | 4;

/** Counts of the class's active students, in all its units together */
export interface ClassInsightsTotals {
  roster: number;
  entered: number;
  progressed: number;
  inactive: number;
}

/** Counts of students in one stage of one unit */
export interface StageInsight {
  stage: InsightStage;
  atStage: number;
  completed: number;
  stalled: number;
}

/** Counts of students in one assigned unit */
export interface UnitInsight {
  unitId: string;
  finished: number;
  awaitingSummary: number;
  outOfOrder: number;
  stages: StageInsight[];
}

/** How a stage's stalled rate compares with the same stage in the class's other units */
export type StalledComparison = 'clear_gap' | 'small_gap' | 'no_comparison';

/** What the counts say about the class, and the action it suggests to the teacher */
export type ClassInsightState =
  | { state: 'INSUFFICIENT_DATA'; action: 'NONE' }
  | { state: 'LOW_ACCESS'; action: 'COPY_REMINDER' }
  | { state: 'JUST_OPENED'; action: 'NONE' }
  | { state: 'LOW_PROGRESS'; action: 'ASSIGN_UNIT' }
  | { state: 'STALLED_SAME_GAME'; action: 'DEMONSTRATE_GAME'; stage: InsightStage }
  | {
      state: 'STALLED_IN_UNIT';
      action: 'PREPARE_LESSON';
      unitId: string;
      stage: InsightStage;
      comparison: StalledComparison;
    }
  | { state: 'UNIT_DONE'; action: 'WRAP_UP_DISCUSSION' }
  | { state: 'ON_TRACK'; action: 'NONE' };

/** Insights about a class. Counts only: never a student's name, identifier or a flag about one student. */
export interface ClassInsightsResponse {
  rulesVersion: number;
  /** ISO 8601 */
  computedAt: string;
  totals: ClassInsightsTotals;
  units: UnitInsight[];
  primary: ClassInsightState;
  secondary: ClassInsightState[];
}
