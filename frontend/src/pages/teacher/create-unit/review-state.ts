import { problems, type Unit, type UnitProblem } from '@beesafe/shared';
import { problemsByPath, withFlagToggled, withText } from './create-unit.ts';

/** What the review step holds: the unit being edited, the fields marked for fixing, and the stages approved */
export interface ReviewState {
  unit: Unit;
  /** The fields marked as wrong, by path. Only a check before assigning marks fields */
  marks: ReadonlyMap<string, UnitProblem>;
  /** The approved stages, by their place in the list */
  approved: ReadonlySet<number>;
}

export type ReviewAction =
  | { type: 'edit'; path: string; text: string }
  | { type: 'toggleFlag'; path: string }
  | { type: 'toggleApproved'; index: number }
  | { type: 'mark'; found: readonly UnitProblem[] };

export const startReview = (unit: Unit): ReviewState => ({ unit, marks: new Map(), approved: new Set() });

/**
 * A field marked as wrong loses its mark when it is fixed. A field is not marked while it is typed in, only when
 * the unit is checked before assigning: a teacher in the middle of a sentence is not told it is wrong
 */
function afterEdit(state: ReviewState, unit: Unit): ReviewState {
  if (state.marks.size === 0) return { ...state, unit };
  const stillWrong = problemsByPath(problems(unit));
  const marks = new Map<string, UnitProblem>();
  for (const path of state.marks.keys()) {
    const found = stillWrong.get(path);
    if (found) marks.set(path, found);
  }
  return { ...state, unit, marks };
}

export function reviewReducer(state: ReviewState, action: ReviewAction): ReviewState {
  switch (action.type) {
    case 'edit':
      return afterEdit(state, withText(state.unit, action.path, action.text));
    case 'toggleFlag':
      return afterEdit(state, withFlagToggled(state.unit, action.path));
    case 'toggleApproved': {
      const approved = new Set(state.approved);
      if (!approved.delete(action.index)) approved.add(action.index);
      return { ...state, approved };
    }
    case 'mark':
      return { ...state, marks: problemsByPath(action.found) };
  }
}
