/**
 * The dashboard's state and the rules that work on it, with no React in them: the filter, the search, the sort,
 * who is selected, and the cheers sent. Nothing here is saved: the class is a sample, and a reload starts again
 * (as on the old page)
 */
import { STAGE_COUNT } from '@beesafe/shared';
import { matchesText } from '../educator-feed/posts.ts';
import { statusOf, STUCK_DAYS, type DemoStudent, type Status } from './demo-class.ts';

export type StatusFilter = 'all' | Status;
export const FILTERS: readonly StatusFilter[] = ['all', 'stuck', 'none', 'go', 'done'];

export type SortKey = 'name' | 'prog' | 'xp' | 'last';
/** 1 = ascending, -1 = descending */
export type SortDirection = 1 | -1;

export interface DashboardState {
  filter: StatusFilter;
  search: string;
  sort: { key: SortKey; direction: SortDirection };
  selected: ReadonlySet<number>;
  /** The cheers each student got, by the student's ID. All of them are from today */
  cheers: Readonly<Record<number, readonly string[]>>;
}

export const initialState: DashboardState = {
  filter: 'all',
  search: '',
  sort: { key: 'prog', direction: -1 },
  selected: new Set(),
  cheers: {},
};

export type DashboardAction =
  | { type: 'filter'; filter: StatusFilter }
  | { type: 'search'; search: string }
  | { type: 'sort'; key: SortKey }
  | { type: 'select'; id: number; on: boolean }
  | { type: 'selectMany'; ids: readonly number[]; on: boolean }
  | { type: 'clearSelection' }
  /* The cheers sent: each student's own text. The selection is cleared */
  | { type: 'cheered'; texts: Readonly<Record<number, string>> };

export function dashboardReducer(state: DashboardState, action: DashboardAction): DashboardState {
  switch (action.type) {
    case 'filter':
      return { ...state, filter: action.filter };
    case 'search':
      return { ...state, search: action.search };
    case 'sort': {
      /* Names and "last seen" start ascending, the rest start with the most; the same column again turns it round */
      const first: SortDirection = action.key === 'name' || action.key === 'last' ? 1 : -1;
      const direction = state.sort.key === action.key ? (-state.sort.direction as SortDirection) : first;
      return { ...state, sort: { key: action.key, direction } };
    }
    case 'select': {
      const selected = new Set(state.selected);
      if (action.on) selected.add(action.id);
      else selected.delete(action.id);
      return { ...state, selected };
    }
    case 'selectMany': {
      const selected = new Set(state.selected);
      for (const id of action.ids) {
        if (action.on) selected.add(id);
        else selected.delete(id);
      }
      return { ...state, selected };
    }
    case 'clearSelection':
      return { ...state, selected: new Set() };
    case 'cheered': {
      const cheers = { ...state.cheers };
      for (const [id, text] of Object.entries(action.texts))
        cheers[Number(id)] = [...(cheers[Number(id)] ?? []), text];
      return { ...state, cheers, selected: new Set() };
    }
  }
}

export const cheersOf = (state: DashboardState, id: number): readonly string[] => state.cheers[id] ?? [];

/** The students the filter and the search show, in the order chosen */
export function visibleStudents(
  students: readonly DemoStudent[],
  { filter, search, sort }: Pick<DashboardState, 'filter' | 'search' | 'sort'>,
  compare: (a: string, b: string) => number,
  lang: string | undefined,
): DemoStudent[] {
  const key: Record<SortKey, (student: DemoStudent) => string | number> = {
    name: (student) => student.name,
    prog: (student) => student.done + (student.inProgress ? 0.5 : 0),
    xp: (student) => student.xp,
    /* Someone who never came is the longest ago */
    last: (student) => student.last ?? 999,
  };
  const by = key[sort.key];
  const query = search.trim();
  return students
    .filter(
      (student) =>
        (filter === 'all' || statusOf(student) === filter) && matchesText(student.name, query, lang),
    )
    .sort((a, b) => {
      const x = by(a);
      const y = by(b);
      return (
        (typeof x === 'string' && typeof y === 'string' ? compare(x, y) : Number(x) - Number(y)) *
        sort.direction
      );
    });
}

/** How many students each filter shows */
export const countByFilter = (students: readonly DemoStudent[], filter: StatusFilter): number =>
  filter === 'all' ? students.length : students.filter((student) => statusOf(student) === filter).length;

/** The ready-made cheer a student starts with: finished, behind, in the middle or just started (an index into the cheers) */
export function defaultCheer(student: DemoStudent | null): number {
  if (!student) return 1;
  if (student.done === STAGE_COUNT) return 3;
  if (student.last === null || student.last >= STUCK_DAYS) return 1;
  return student.done >= 3 ? 2 : 0;
}

/** A cheer for one student: the name token and the stage token are replaced by her name and the stage she is on */
export function fillCheer(
  text: string,
  student: Pick<DemoStudent, 'name' | 'done'>,
  tokens: { name: string; stage: string },
  stageNames: readonly string[],
): string {
  return text
    .replaceAll(tokens.name, student.name)
    .replaceAll(tokens.stage, stageNames[Math.min(student.done, STAGE_COUNT - 1)] ?? '');
}
