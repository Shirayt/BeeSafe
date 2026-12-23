// The numbers on the teacher's class page: one unit, a choice of units, a class with no students, and a failed load
import type { ClassAssignmentView, StageNumber } from '@beesafe/shared';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, test } from 'vitest';
import he from '../../../i18n/locales/he.json';
import { renderApp } from '../../../test/render.tsx';
import { server } from '../../../test/server.ts';
import { todayInJerusalem } from './class-summary.ts';

const home = he.teacherHome;
const progressPath = '/api/teacher/classes/one/progress';

const assignment = (
  unitId: string,
  title: string,
  assignedAt: string,
  dueAt: string | null = null,
): ClassAssignmentView => ({ id: `assignment-${unitId}`, unit: { id: unitId, title }, assignedAt, dueAt });

const withClass = (...assignments: ClassAssignmentView[]) => {
  server.use(
    http.get('/api/teacher/classes', () =>
      HttpResponse.json({
        classes: [{ id: 'one', name: 'Class A', academicYear: null, assignments }],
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

const withProgress = (...units: { unitId: string; students: ReturnType<typeof student>[] }[]) => {
  server.use(http.get(progressPath, () => HttpResponse.json({ units })));
};

/* The card above the numbers has its own tests (InsightsCard.test.tsx) */
beforeEach(() => {
  server.use(
    http.get('/api/teacher/classes/one/insights', () =>
      HttpResponse.json({
        rulesVersion: 1,
        computedAt: '2026-12-20T08:00:00.000Z',
        totals: { roster: 10, entered: 10, progressed: 10, inactive: 0 },
        units: [],
        primary: { state: 'ON_TRACK', action: 'NONE' },
        secondary: [],
      }),
    ),
  );
});

/** The number next to a label, in a tile or a card */
const numberOf = (label: string) => screen.getByText(label).previousElementSibling;

test('one assigned unit shows the class, the unit, the average, the groups, each game and the visits', async () => {
  withClass(assignment('u1', 'Strangers', '2026-12-01T08:00:00.000Z', '2026-12-31T08:00:00.000Z'));
  withProgress({
    unitId: 'u1',
    students: [
      student('Ada Secret', [1, 2, 3, 4], daysAgo(0)),
      student('Ben Secret', [1, 2], daysAgo(1)),
      student('Cy Secret', [], null),
      student('Dee Secret', [1], daysAgo(20)),
    ],
  });
  renderApp('/teacher/classes/one');

  /* 7 stages of 16 */
  expect(await screen.findByText('44%')).toBeVisible();
  expect(screen.getByRole('heading', { level: 1, name: 'Class A' })).toBeVisible();
  expect(screen.getByText('Strangers')).toBeVisible();
  const dates = home.summary.assignedDue.replace('{{date}}', '1.12.2026').replace('{{due}}', '31.12.2026');
  expect(screen.getByText(dates)).toBeVisible();
  expect(numberOf(home.summary.finished)).toHaveTextContent('1');
  expect(numberOf(home.summary.inProgress)).toHaveTextContent('2');
  expect(numberOf(home.summary.notStarted)).toHaveTextContent('1');

  const hidden = screen.getAllByRole('list').find((list) => list.className.includes('sr-only'));
  if (!hidden) throw new Error('The list for screen readers is missing');
  const counts = within(hidden);
  expect(counts.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    `${home.summary.n0}: 1 תלמידים`,
    `${home.summary.n1}: 1 תלמידים`,
    `${home.summary.n2}: 1 תלמידים`,
    `${home.summary.n3}: 0 תלמידים`,
    `${home.summary.n4}: 1 תלמידים`,
  ]);

  const games = within(screen.getByRole('region', { name: home.games.title }));
  expect(games.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    '1. תיק החקירה3 מתוך 4',
    '2. ממלכת הדבורה2 מתוך 4',
    '3. מכונת הזמן1 מתוך 4',
    '4. נחיל העזרה1 מתוך 4',
  ]);
  expect(games.getByText(home.games.finishedNote.replace('{{n}}', '1'))).toBeVisible();

  const visits = within(screen.getByRole('region', { name: home.visits.title }));
  expect(visits.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    `1${home.visits.outOf.replace('{{total}}', '4')}${home.visits.today}`,
    `1${home.visits.outOf.replace('{{total}}', '4')}${home.visits.week}`,
    `2${home.visits.outOf.replace('{{total}}', '4')}${home.visits.away}`,
  ]);

  expect(screen.queryByRole('combobox', { name: home.unitPicker })).not.toBeInTheDocument();
  expect(screen.queryByText(/Secret/)).not.toBeInTheDocument();
});

test('with two assigned units she can choose, and the latest one is shown first, in either order', async () => {
  const older = assignment('old', 'Older unit', '2026-12-01T08:00:00.000Z');
  const newer = assignment('new', 'Newer unit', '2026-12-10T08:00:00.000Z');
  withProgress(
    { unitId: 'old', students: [student('A', [1, 2, 3, 4], null)] },
    { unitId: 'new', students: [student('A', [], null)] },
  );
  const user = userEvent.setup();

  for (const order of [
    [older, newer],
    [newer, older],
  ]) {
    withClass(...order);
    const { unmount } = renderApp('/teacher/classes/one');
    const picker = await screen.findByRole('combobox', { name: home.unitPicker });
    expect(picker).toHaveValue('new');
    expect(await screen.findByText('0%')).toBeVisible();
    expect(screen.getByText('Newer unit', { selector: 'bdi' })).toBeVisible();

    await user.selectOptions(picker, 'old');
    expect(screen.getByText('100%')).toBeVisible();
    expect(screen.getByText('Older unit', { selector: 'bdi' })).toBeVisible();
    unmount();
  }
});

test('a unit with no students says so, and shows no numbers', async () => {
  withClass(assignment('u1', 'Strangers', '2026-12-01T08:00:00.000Z'));
  withProgress({ unitId: 'u1', students: [] });
  renderApp('/teacher/classes/one');

  expect(await screen.findByText(he.classProgress.noStudents)).toBeVisible();
  expect(screen.getByRole('heading', { level: 1, name: 'Class A' })).toBeVisible();
  expect(screen.getByText('Strangers')).toBeVisible();
  expect(document.body).not.toHaveTextContent('%');
  expect(document.body).not.toHaveTextContent('NaN');
  expect(screen.queryByText(home.summary.distributionTitle)).not.toBeInTheDocument();
  expect(screen.queryByText(home.games.title)).not.toBeInTheDocument();
  expect(screen.queryByText(home.visits.title)).not.toBeInTheDocument();
});

test('a progress request that failed says so, and the retry asks again', async () => {
  withClass(assignment('u1', 'Strangers', '2026-12-01T08:00:00.000Z'));
  server.use(
    http.get(progressPath, () => new HttpResponse(null, { status: 503 }), { once: true }),
    http.get(progressPath, () =>
      HttpResponse.json({ units: [{ unitId: 'u1', students: [student('A', [1, 2], null)] }] }),
    ),
  );
  renderApp('/teacher/classes/one');

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(he.classProgress.error);
  expect(screen.getByRole('heading', { level: 1, name: 'Class A' })).toBeVisible();
  await userEvent.setup().click(within(alert).getByRole('button', { name: he.classAssignments.retry }));
  expect(await screen.findByText('50%')).toBeVisible();
});
