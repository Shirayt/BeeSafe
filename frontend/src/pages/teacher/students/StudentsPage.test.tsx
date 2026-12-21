// The students page of a teacher's class: the table, the filter and the search, the choice of unit, and its states
import type { ClassAssignmentView, StageNumber } from '@beesafe/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import he from '../../../i18n/locales/he.json';
import { renderApp } from '../../../test/render.tsx';
import { server } from '../../../test/server.ts';
import { todayInJerusalem } from '../home/class-summary.ts';

const text = he.teacherStudents;
const progressPath = '/api/teacher/classes/one/progress';

const assignment = (
  unitId: string,
  title: string,
  assignedAt: string,
  dueAt: string | null = null,
): ClassAssignmentView => ({ id: `assignment-${unitId}`, unit: { id: unitId, title }, assignedAt, dueAt });

const withClasses = (...classes: { id: string; assignments: ClassAssignmentView[] }[]) => {
  server.use(
    http.get('/api/teacher/classes', () =>
      HttpResponse.json({
        classes: classes.map(({ id, assignments }) => ({
          id,
          name: id === 'one' ? 'Class A' : 'Class B',
          academicYear: null,
          assignments,
        })),
        readyUnits: [],
      }),
    ),
  );
};

/** A day, counted back from today in Jerusalem */
const daysAgo = (days: number) => {
  const [year = 0, month = 1, day = 1] = todayInJerusalem(new Date()).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day - days)).toISOString().slice(0, 10);
};

const student = (name: string, stages: StageNumber[], lastVisit: string | null) => ({
  name,
  stagesCompleted: stages.length,
  stages,
  done: stages.length === 4,
  lastVisit,
});

const CLASS = [
  student('דנה', [1, 2, 3, 4], daysAgo(0)),
  student('אורי', [], null),
  student('גיל', [1, 2, 3], daysAgo(1)),
  student('בר', [1], daysAgo(5)),
];

const withProgress = (...units: { unitId: string; students: ReturnType<typeof student>[] }[]) => {
  server.use(http.get(progressPath, () => HttpResponse.json({ units })));
};

const oneUnit = () => {
  withClasses({ id: 'one', assignments: [assignment('u1', 'Strangers', '2026-12-01T08:00:00.000Z')] });
  withProgress({ unitId: 'u1', students: CLASS });
};

/** The names in the table, top to bottom */
const names = () => screen.queryAllByRole('rowheader').map((cell) => cell.textContent);
const rowOf = (name: string) => within(screen.getByRole('rowheader', { name }).closest('tr') as HTMLElement);

test('one assigned unit shows each student, by name, with games, status and last visit', async () => {
  oneUnit();
  renderApp('/teacher/classes/one/students');

  expect(await screen.findByRole('heading', { level: 1, name: 'התלמידים של Class A' })).toBeVisible();
  await screen.findByRole('table');
  expect(screen.getByText(text.subtitle.replace('{{unit}}', 'Strangers'))).toBeVisible();
  expect(names()).toEqual(['אורי', 'בר', 'גיל', 'דנה']);
  expect(
    within(screen.getByRole('table'))
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent),
  ).toEqual([text.columns.name, text.columns.games, text.columns.status, text.columns.last]);

  expect(rowOf('אורי').getByText(text.status.notStarted)).toBeVisible();
  expect(rowOf('אורי').getByText(text.last.never)).toBeVisible();
  expect(rowOf('אורי').getByText('0 מתוך 4')).toBeVisible();
  expect(rowOf('בר').getByText(text.status.inProgress)).toBeVisible();
  expect(rowOf('בר').getByText(text.last.daysAgo.replace('{{n}}', '5'))).toBeVisible();
  expect(rowOf('גיל').getByText(text.last.yesterday)).toBeVisible();
  expect(rowOf('גיל').getByText('3 מתוך 4')).toBeVisible();
  expect(rowOf('דנה').getByText(text.status.finished)).toBeVisible();
  expect(rowOf('דנה').getByText(text.last.today)).toBeVisible();
  const completed = text.completed.replace('{{games}}', 'תיק החקירה');
  expect(rowOf('בר').getByRole('group', { name: completed })).toBeVisible();
  expect(rowOf('אורי').getByRole('group', { name: he.teacherHome.summary.n0 })).toBeVisible();

  expect(screen.getByText(text.note)).toBeVisible();
  expect(screen.queryByRole('combobox', { name: he.teacherHome.unitPicker })).not.toBeInTheDocument();
  const nav = within(screen.getByRole('navigation'));
  expect(nav.getByRole('link', { name: text.nav })).toHaveAttribute('aria-current', 'page');
  expect(nav.getByRole('link', { name: text.nav })).toHaveAttribute('href', '/teacher/classes/one/students');
  expect(nav.getByRole('link', { name: he.teacherShell.nav.units })).not.toHaveAttribute('aria-current');
});

test('with two assigned units she can choose, and the latest is shown first', async () => {
  withClasses({
    id: 'one',
    assignments: [
      assignment('new', 'Newer unit', '2026-12-10T08:00:00.000Z'),
      assignment('old', 'Older unit', '2026-12-01T08:00:00.000Z'),
    ],
  });
  withProgress(
    { unitId: 'old', students: [student('Old student', [1], null)] },
    { unitId: 'new', students: [student('New student', [], null)] },
  );
  renderApp('/teacher/classes/one/students');

  const picker = await screen.findByRole('combobox', { name: he.teacherHome.unitPicker });
  expect(picker).toHaveValue('new');
  await screen.findByRole('table');
  expect(names()).toEqual(['New student']);

  await userEvent.setup().selectOptions(picker, 'old');
  expect(names()).toEqual(['Old student']);
  expect(screen.getByText(text.subtitle.replace('{{unit}}', 'Older unit'))).toBeVisible();
});

test('the filter shows one status, with a count on each button and the pressed one marked', async () => {
  oneUnit();
  const user = userEvent.setup();
  renderApp('/teacher/classes/one/students');
  await screen.findByRole('table');

  const group = within(screen.getByRole('group', { name: text.filter.label }));
  const button = (label: string) => group.getByRole('button', { name: label });
  expect(button('הכול (4)')).toHaveAttribute('aria-pressed', 'true');
  expect(button('סיימו (1)')).toHaveAttribute('aria-pressed', 'false');
  expect(button('בתהליך (2)')).toBeVisible();
  expect(button('טרם התחילו (1)')).toBeVisible();

  await user.click(button('בתהליך (2)'));
  expect(names()).toEqual(['בר', 'גיל']);
  expect(button('בתהליך (2)')).toHaveAttribute('aria-pressed', 'true');
  expect(button('הכול (4)')).toHaveAttribute('aria-pressed', 'false');

  await user.click(button('סיימו (1)'));
  expect(names()).toEqual(['דנה']);
  await user.click(button('הכול (4)'));
  expect(names()).toHaveLength(4);
});

test('the search and the filter combine, and a search with no match can be cleared', async () => {
  oneUnit();
  const user = userEvent.setup();
  renderApp('/teacher/classes/one/students');
  await screen.findByRole('table');

  const search = screen.getByRole('searchbox', { name: text.search.label });
  expect(search).toHaveAttribute('placeholder', text.search.placeholder);
  await user.type(search, 'ג');
  expect(names()).toEqual(['גיל']);

  await user.click(screen.getByRole('button', { name: 'סיימו (1)' }));
  expect(screen.getByText(text.noMatch)).toBeVisible();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: text.clear }));
  expect(names()).toEqual(['אורי', 'בר', 'גיל', 'דנה']);
  expect(search).toHaveValue('');
  expect(screen.getByRole('button', { name: 'הכול (4)' })).toHaveAttribute('aria-pressed', 'true');
});

test('a unit with no students says so, and shows no table', async () => {
  withClasses({ id: 'one', assignments: [assignment('u1', 'Strangers', '2026-12-01T08:00:00.000Z')] });
  withProgress({ unitId: 'u1', students: [] });
  renderApp('/teacher/classes/one/students');

  expect(await screen.findByText(he.classProgress.noStudents)).toBeVisible();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
});

test('a class with no assigned unit links to where units are assigned', async () => {
  withClasses({ id: 'one', assignments: [] });
  renderApp('/teacher/classes/one/students');

  expect(await screen.findByText(he.classAssignments.empty)).toBeVisible();
  expect(screen.getByRole('link', { name: he.teacherHome.assign })).toHaveAttribute(
    'href',
    '/teacher/classes/one/units',
  );
});

test('a progress request that failed says so, and the retry asks again', async () => {
  withClasses({ id: 'one', assignments: [assignment('u1', 'Strangers', '2026-12-01T08:00:00.000Z')] });
  server.use(
    http.get(progressPath, () => new HttpResponse(null, { status: 503 }), { once: true }),
    http.get(progressPath, () => HttpResponse.json({ units: [{ unitId: 'u1', students: CLASS }] })),
  );
  renderApp('/teacher/classes/one/students');

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(he.classProgress.error);
  await userEvent.setup().click(within(alert).getByRole('button', { name: he.classAssignments.retry }));
  await screen.findByRole('table');
  expect(names()).toHaveLength(4);
});

test('choosing another class in the header stays on the students page', async () => {
  withClasses({ id: 'one', assignments: [] }, { id: 'two', assignments: [] });
  const { router } = renderApp('/teacher/classes/one/students');

  const select = await screen.findByRole('combobox', { name: he.teacherShell.classLabel });
  await userEvent.setup().selectOptions(select, 'two');
  await waitFor(() => {
    expect(router.state.location.pathname).toBe('/teacher/classes/two/students');
  });
  expect(await screen.findByRole('heading', { level: 1, name: 'התלמידים של Class B' })).toBeVisible();
});
