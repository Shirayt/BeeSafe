import { STAGES, type StageKey, type StageNumber, type StoredUnit, type UnitView } from '@beesafe/shared';
import { createContext, use } from 'react';

/** What a stage's data says for QueenB: her line when the stage opens, and her hints. Both are optional */
export interface StageLines {
  opening?: string | undefined;
  hints?: readonly string[] | undefined;
}

/** The lines of stage `stage`: from the data the server sent for it, or from the unit's own stage */
export function stageLinesOf(
  stage: StageNumber,
  unit: StoredUnit,
  data: Pick<UnitView, 'phoneCase' | 'beeKingdom' | 'timeMachine' | 'swarm'>,
): StageLines | undefined {
  const sent = [data.phoneCase, data.beeKingdom, data.timeMachine, data.swarm][stage - 1];
  if (sent) return sent;
  const key = STAGES.find((each) => each.n === stage)?.key;
  return key && (unit as Partial<Record<StageKey, StageLines>>)[key];
}

/** The lines of the stage on the page, given by the stage route */
export const StageLinesContext = createContext<StageLines | undefined>(undefined);

export const useStageLines = (): StageLines | undefined => use(StageLinesContext);
