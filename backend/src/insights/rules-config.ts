/** The version of the class insight rules. Raise it when a rule or a threshold changes */
export const RULES_VERSION = 1;

/** The thresholds of the class insight rules (class-rules.ts). Rates are between 0 and 1 */
export const CLASS_RULES = {
  minStudents: 10,
  minEnteredRate: 0.7,
  minProgressedRate: 0.5,
  stalledRate: 0.5,
  finishedRate: 0.7,
  newUnitDays: 7,
  clearGap: 0.25,
  maxSecondary: 2,
} as const;

/** After this many days without progress, a student who still visits is stalled; without a visit too, inactive */
export const STALL_DAYS = 7;

/** The worlds of stage 2. All of them cleared and no score means the student did not open the stage's summary */
export const WORLDS_TOTAL = 4;
