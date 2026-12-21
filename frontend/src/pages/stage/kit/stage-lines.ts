import { createContext, use } from 'react';

/** What a stage's data says for QueenB: her line when the stage opens, and her hints. Both are optional */
export interface StageLines {
  opening?: string | undefined;
  hints?: readonly string[] | undefined;
}

/** The lines of the stage on the page, given by the stage route */
export const StageLinesContext = createContext<StageLines | undefined>(undefined);

export const useStageLines = (): StageLines | undefined => use(StageLinesContext);
