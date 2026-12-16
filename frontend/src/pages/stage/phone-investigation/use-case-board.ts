import { useCallback, useMemo, useRef, useState } from 'react';
import { useSaveStageState } from '../../../api/progress.ts';
import { boardValue, EMPTY_BOARD, type CaseBoard } from './case-board.ts';

export interface CaseBoardState {
  /** The board shown */
  board: CaseBoard;
  /** Shows a board without saving it: the one saved, when the investigation starts */
  load: (board: CaseBoard) => void;
  /**
   * Changes the board and saves it, whole, unless nothing changed; gives the new board. The change is made to the
   * board of the last change, known before React renders it, so changes made in a row each build on the one before
   */
  change: (update: (board: CaseBoard) => CaseBoard) => CaseBoard;
}

/** The investigation board of stage 1, saved for the player under the unit's `case` */
export function useCaseBoard(unitId: string): CaseBoardState {
  const { mutate: save } = useSaveStageState(unitId, 'case');
  const [board, setBoard] = useState<CaseBoard>(EMPTY_BOARD);
  const boardRef = useRef<CaseBoard>(EMPTY_BOARD);
  const load = useCallback((next: CaseBoard) => {
    boardRef.current = next;
    setBoard(next);
  }, []);
  const change = useCallback(
    (update: (board: CaseBoard) => CaseBoard) => {
      const next = update(boardRef.current);
      if (next !== boardRef.current) {
        load(next);
        save(boardValue(next));
      }
      return next;
    },
    [load, save],
  );
  return useMemo(() => ({ board, load, change }), [board, load, change]);
}
