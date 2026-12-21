import type { Swarm, TimeMachine, BeeKingdom, PhoneCase, StageNumber, UnitV5 } from '@beesafe/shared';

/** What every stage page gets from the stage route */
export interface StagePageProps {
  unit: UnitV5 & { id: string };
  stage: StageNumber;
  phoneCase: PhoneCase;
  beeKingdom: BeeKingdom;
  timeMachine: TimeMachine;
  swarm: Swarm;
}
