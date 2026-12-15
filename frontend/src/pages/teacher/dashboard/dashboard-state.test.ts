import { expect, test } from 'vitest';
import { dashboard } from '../../../content/he/dashboard.ts';
import {
  countByFilter,
  dashboardReducer,
  defaultCheer,
  fillCheer,
  initialState,
  visibleStudents,
  type DashboardAction,
  type DashboardState,
} from './dashboard-state.ts';
import { demoClass } from './demo-class.ts';

const students = demoClass(dashboard.students);
const student = (index: number) => {
  const found = students[index];
  if (!found) throw new Error(`no student ${String(index)}`);
  return found;
};
const compare = new Intl.Collator('he', { numeric: true }).compare;
const names = (state: Partial<DashboardState>) =>
  visibleStudents(students, { ...initialState, ...state }, compare, 'he').map((student) => student.name);
const run = (...actions: DashboardAction[]) => actions.reduce(dashboardReducer, initialState);

test('it starts with everyone, sorted by progress, the most first', () => {
  const list = visibleStudents(students, initialState, compare, 'he');
  expect(list).toHaveLength(29);
  expect(list[0]?.done).toBe(5);
  expect(list.at(-1)?.done).toBe(0);
});

test('the filters show who is stuck, who has not started, who is on the way and who finished', () => {
  expect(names({ filter: 'stuck' })).toHaveLength(2);
  expect(countByFilter(students, 'all')).toBe(29);
  expect(
    (['stuck', 'none', 'go', 'done'] as const).reduce(
      (sum, filter) => sum + countByFilter(students, filter),
      0,
    ),
  ).toBe(29);
  expect(countByFilter(students, 'done')).toBe(4);
  expect(names({ filter: 'done' })).toHaveLength(4);
});

test('the search finds a name inside it, whatever the case', () => {
  expect(names({ search: 'נועה' })).toEqual(['נועה']);
  expect(names({ search: '  יע ' })).toEqual(['יעל']);
  expect(names({ search: 'zzz' })).toEqual([]);
});

test('sorting by name goes up, then down on the same column again', () => {
  const byName = run({ type: 'sort', key: 'name' });
  expect(byName.sort).toEqual({ key: 'name', direction: 1 });
  const list = names(byName);
  expect(list).toEqual([...list].sort(compare));
  expect(run({ type: 'sort', key: 'name' }, { type: 'sort', key: 'name' }).sort.direction).toBe(-1);
});

test('XP starts with the most, and the last visit with the most recent; never is the longest ago', () => {
  expect(run({ type: 'sort', key: 'xp' }).sort).toEqual({ key: 'xp', direction: -1 });
  expect(visibleStudents(students, run({ type: 'sort', key: 'xp' }), compare, 'he')[0]?.xp).toBe(809);
  const last = visibleStudents(students, run({ type: 'sort', key: 'last' }), compare, 'he');
  expect(last[0]?.last).toBe(0);
  expect(last.at(-1)?.last).toBeNull();
});

test('selecting one, all of those shown, and clearing', () => {
  let state = run({ type: 'select', id: 3, on: true }, { type: 'select', id: 5, on: true });
  expect([...state.selected]).toEqual([3, 5]);
  state = dashboardReducer(state, { type: 'select', id: 3, on: false });
  expect([...state.selected]).toEqual([5]);
  state = dashboardReducer(state, { type: 'selectMany', ids: [1, 2], on: true });
  expect([...state.selected]).toEqual([5, 1, 2]);
  state = dashboardReducer(state, { type: 'selectMany', ids: [1, 5], on: false });
  expect([...state.selected]).toEqual([2]);
  expect(dashboardReducer(state, { type: 'clearSelection' }).selected.size).toBe(0);
});

test('sending cheers adds each student’s own text and clears the selection', () => {
  const state = run(
    { type: 'select', id: 1, on: true },
    { type: 'cheered', texts: { 1: 'a', 2: 'b' } },
    { type: 'cheered', texts: { 1: 'c' } },
  );
  expect(state.cheers).toEqual({ 1: ['a', 'c'], 2: ['b'] });
  expect(state.selected.size).toBe(0);
});

test('the cheer a student starts with: finished, behind, going well, or just started', () => {
  expect(defaultCheer(student(2))).toBe(3);
  expect(defaultCheer(student(5))).toBe(1);
  expect(defaultCheer(student(7))).toBe(1);
  expect(defaultCheer(student(4))).toBe(2);
  expect(defaultCheer(student(1))).toBe(0);
  expect(defaultCheer(null)).toBe(1);
});

test('a cheer has the student’s name and the stage she is on in place of its tokens', () => {
  const tokens = { name: '{שם}', stage: '{שלב}' };
  const stages = ['א', 'ב', 'ג', 'ד', 'ה'];
  expect(fillCheer('היי {שם}, "{שלב}" מחכה', { name: 'נועה', done: 2 }, tokens, stages)).toBe(
    'היי נועה, "ג" מחכה',
  );
  /* One who finished everything stays on the last stage */
  expect(fillCheer('{שלב} {שלב}', { name: 'x', done: 5 }, tokens, stages)).toBe('ה ה');
});
