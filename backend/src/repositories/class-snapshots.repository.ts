import type { ClassInsightsResponse } from '@beesafe/shared';

/** What the insights said about a class in one week. Counts only: nothing of one student */
export interface ClassWeeklySnapshot {
  classId: string;
  /** The Sunday that starts the week, YYYY-MM-DD */
  weekStart: string;
  rulesVersion: number;
  metrics: Pick<ClassInsightsResponse, 'totals' | 'units' | 'primary'>;
}

export interface ClassSnapshotsRepository {
  /**
   * Saves the snapshot unless its class has one of that week, and says whether it did. The first one of a week is
   * never overwritten, also when two are saved at the same time
   */
  insertIfMissing(snapshot: ClassWeeklySnapshot): Promise<boolean>;
  /** Every snapshot of the class, the oldest week first */
  listByClass(classId: string): Promise<ClassWeeklySnapshot[]>;
}
