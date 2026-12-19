import type { Swarm, TimeMachine, BeeKingdom, PhoneCase, StageNumber, StoredUnit } from '@beesafe/shared';

/** What every stage page gets from the stage route */
export interface StagePageProps {
  unit: StoredUnit;
  stage: StageNumber;
  /** The unit's phone case, which the server sends with a unit that has one (UnitView.phoneCase): stage 1's phone page plays it */
  phoneCase?: PhoneCase | undefined;
  /** The unit's Bee Kingdom, which the server sends with a unit whose stage 2 is not in its template yet (UnitView.beeKingdom) */
  beeKingdom?: BeeKingdom | undefined;
  timeMachine?: TimeMachine | undefined;
  /** The unit's Swarm, which the server sends with a rich unit (UnitView.swarm) */
  swarm?: Swarm | undefined;
}
