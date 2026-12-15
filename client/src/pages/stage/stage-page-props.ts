import type { StageNumber, StoredUnit } from '@beesafe/shared';

/** What every stage page gets from the stage route */
export interface StagePageProps {
  unit: StoredUnit;
  stage: StageNumber;
}
