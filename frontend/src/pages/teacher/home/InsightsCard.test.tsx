// The insights at the top of the teacher's class page: each state and its button, the reminder, and a failed load
import type {
  ClassAssignmentView,
  ClassInsightsResponse,
  ClassInsightState,
  StalledComparison,
  UnitInsight,
} from '@beesafe/shared';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { stages } from '../../../content/he/stages.ts';
import he from '../../../i18n/locales/he.json';
import { renderApp } from '../../../test/render.tsx';
import { server } from '../../../test/server.ts';

const texts = he.classInsights;
const insightsPath = '/api/teacher/classes/one/insights';
const game = stages[2]?.name ?? '';

const assignment = (unitId: string, title: string): ClassAssignmentView => ({
  id: `assignment-${unitId}`,
  unit: { id: unitId, title },
  assignedAt: '2026-12-01T08:00:00.000Z',
  dueAt: null,
});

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

/** A unit where 7 of the 11 students who reached the third game stalled there */
const unit = (unitId: string, awaitingSummary = 0): UnitInsight => ({
  unitId,
  finished: 2,
  awaitingSummary,
  outOfOrder: 0,
  stages: [
    { stage: 1, atStage: 14, completed: 13, stalled: 1 },
    { stage: 2, atStage: 13, completed: 11, stalled: 2 },
    { stage: 3, atStage: 11, completed: 3, stalled: 7 },
    { stage: 4, atStage: 3, completed: 2, stalled: 0 },
  ],
});

const withInsights = (primary: ClassInsightState, rest: Partial<ClassInsightsResponse> = {}) => {
  const response: ClassInsightsResponse = {
    rulesVersion: 1,
    computedAt: '2026-12-20T08:00:00.000Z',
    totals: { roster: 20, entered: 12, progressed: 5, inactive: 0 },
    units: [unit('u1'), unit('u2')],
    primary,
    secondary: [],
    ...rest,
  };
  server.use(http.get(insightsPath, () => HttpResponse.json(response)));
};

const stalledInUnit = (comparison: StalledComparison = 'clear_gap'): ClassInsightState => ({
  state: 'STALLED_IN_UNIT',
  action: 'PREPARE_LESSON',
  unitId: 'u2',
  stage: 3,
  comparison,
});
const LOW_ACCESS: ClassInsightState = { state: 'LOW_ACCESS', action: 'COPY_REMINDER' };
const ON_TRACK: ClassInsightState = { state: 'ON_TRACK', action: 'NONE' };

const LOW_ACCESS_TITLE = '12 מתוך 20 תלמידים נכנסו עד עכשיו';
const STALLED_TITLE = `7 מתוך 11 תלמידים שהגיעו ל"${game}" לא התקדמו השבוע`;

/** The card, once it has its insights */
const card = async (title: string) => within(await screen.findByRole('region', { name: title }));

beforeEach(() => {
  withClass(assignment('u1', 'Strangers'), assignment('u2', 'Bullying'));
});

const toUnits = { role: 'link' } as const;
const states: {
  insight: ClassInsightState;
  title: string;
  attention: boolean;
  button: { role: 'link' | 'button'; name: string } | null;
}[] = [
  {
    insight: { state: 'INSUFFICIENT_DATA', action: 'NONE' },
    title: 'בכיתה פחות מ-10 תלמידים',
    attention: false,
    button: null,
  },
  {
    insight: LOW_ACCESS,
    title: LOW_ACCESS_TITLE,
    attention: true,
    button: { role: 'button', name: 'העתקת תזכורת' },
  },
  {
    insight: { state: 'JUST_OPENED', action: 'NONE' },
    title: 'היחידות הוקצו השבוע',
    attention: false,
    button: null,
  },
  {
    insight: { state: 'LOW_PROGRESS', action: 'ASSIGN_UNIT' },
    title: 'ל-5 מתוך 12 תלמידים שנכנסו יש התקדמות שנשמרה',
    attention: true,
    button: { ...toUnits, name: 'ליחידות הכיתה' },
  },
  {
    insight: { state: 'STALLED_SAME_GAME', action: 'DEMONSTRATE_GAME', stage: 3 },
    title: `בכמה יחידות, לפחות חצי מהתלמידים שהגיעו ל"${game}" לא התקדמו השבוע`,
    attention: true,
    button: null,
  },
  {
    insight: stalledInUnit(),
    title: STALLED_TITLE,
    attention: true,
    button: { ...toUnits, name: 'ליחידות הכיתה' },
  },
  {
    insight: { state: 'UNIT_DONE', action: 'WRAP_UP_DISCUSSION' },
    title: 'רוב הכיתה סיימה את היחידות שהוקצו',
    attention: false,
    button: { ...toUnits, name: 'הקצאת יחידה נוספת' },
  },
  { insight: ON_TRACK, title: 'הכיתה מתקדמת כרגיל', attention: false, button: null },
];

test.each(states)(
  '$insight.state shows its title, and its button or none',
  async ({ insight, title, attention, button }) => {
    withInsights(insight);
    renderApp('/teacher/classes/one');
    const shown = await card(title);

    expect(shown.queryAllByText(texts.label)).toHaveLength(attention ? 1 : 0);
    const actions = [...shown.queryAllByRole('button'), ...shown.queryAllByRole('link')];
    expect(actions).toHaveLength(button ? 1 : 0);
    if (button) expect(shown.getByRole(button.role, { name: button.name })).toBeVisible();
    if (button?.role === 'link') expect(actions[0]).toHaveAttribute('href', '/teacher/classes/one/units');
  },
);

test.each([
  ['clear_gap', texts.stalledInUnit.clearGap],
  ['small_gap', texts.stalledInUnit.smallGap],
  ['no_comparison', texts.stalledInUnit.noComparison],
] as const)('a unit where students stall names it, and says what a %s means', async (comparison, text) => {
  withInsights(stalledInUnit(comparison));
  renderApp('/teacher/classes/one');
  const shown = await card(STALLED_TITLE);
  expect(shown.getByText('ביחידה "Bullying".')).toBeVisible();
  expect(shown.getByText(text)).toBeVisible();
});

test('a secondary state has its title and its unit, and no button of its own', async () => {
  withInsights(LOW_ACCESS, { secondary: [stalledInUnit()] });
  renderApp('/teacher/classes/one');
  const shown = await card(LOW_ACCESS_TITLE);
  expect(shown.getByText(STALLED_TITLE)).toBeVisible();
  expect(shown.getByText('ביחידה "Bullying".')).toBeVisible();
  expect(shown.queryByText(texts.stalledInUnit.clearGap)).not.toBeInTheDocument();
  expect(shown.getAllByRole('button')).toHaveLength(1);
  expect(shown.queryByRole('link')).not.toBeInTheDocument();
});

test.each([
  { counts: [0, 0], line: null },
  { counts: [0, 1], line: 'ביחידה "Bullying", תלמיד אחד סיים את כל העולמות ורק צריך ללחוץ על סיכום.' },
  { counts: [1, 3], line: 'ביחידה "Bullying", 3 תלמידים סיימו את כל העולמות ורק צריכים ללחוץ על סיכום.' },
  { counts: [3, 3], line: 'ביחידה "Strangers", 3 תלמידים סיימו את כל העולמות ורק צריכים ללחוץ על סיכום.' },
])('with $counts students waiting for the summary, one line at most', async ({ counts, line }) => {
  withInsights(ON_TRACK, { units: [unit('u1', counts[0]), unit('u2', counts[1])] });
  renderApp('/teacher/classes/one');
  const shown = await card(texts.onTrack.title);
  expect(shown.queryAllByText(/סיכום/).map((element) => element.textContent)).toEqual(line ? [line] : []);
});

test('the reminder is copied, and the card says so and shows it', async () => {
  const user = userEvent.setup();
  withInsights(LOW_ACCESS);
  renderApp('/teacher/classes/one');
  const shown = await card(LOW_ACCESS_TITLE);
  expect(shown.getByRole('status')).toBeEmptyDOMElement();
  await user.click(shown.getByRole('button', { name: texts.lowAccess.button }));

  expect(await shown.findByText(texts.copied)).toBeVisible();
  expect(shown.getByRole('status')).toHaveTextContent(texts.copied);
  expect(shown.getByRole('status')).toHaveTextContent(texts.reminder);
  expect(await navigator.clipboard.readText()).toBe(texts.reminder);
});

test('a reminder that could not be copied is shown, to copy by hand', async () => {
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Not allowed'));
  withInsights(LOW_ACCESS);
  renderApp('/teacher/classes/one');
  const shown = await card(LOW_ACCESS_TITLE);
  await user.click(shown.getByRole('button', { name: texts.lowAccess.button }));

  expect(await shown.findByText(texts.copyFailed)).toBeVisible();
  expect(shown.getByRole('status')).toHaveTextContent(texts.reminder);
  expect(shown.queryByText(texts.copied)).not.toBeInTheDocument();
});

test('insights that failed say so and can be asked for again, and the rest of the page is there', async () => {
  server.use(
    http.get('/api/teacher/classes/one/progress', () =>
      HttpResponse.json({
        units: ['u1', 'u2'].map((unitId) => ({
          unitId,
          students: [{ name: 'A', stagesCompleted: 2, stages: [1, 2], done: false, lastVisit: null }],
        })),
      }),
    ),
    http.get(insightsPath, () => new HttpResponse(null, { status: 503 })),
  );
  renderApp('/teacher/classes/one');

  expect(await screen.findByText(texts.error.title)).toBeVisible();
  expect(screen.getByText(texts.error.body)).toBeVisible();
  expect(await screen.findByRole('region', { name: he.teacherHome.games.title })).toBeVisible();

  withInsights(ON_TRACK);
  await userEvent.setup().click(screen.getByRole('button', { name: texts.retry }));
  await card(texts.onTrack.title);
  expect(screen.queryByText(texts.error.title)).not.toBeInTheDocument();
});

test('a class with no units has no card, and its insights are not asked for', async () => {
  const asked = vi.fn();
  withClass();
  server.use(
    http.get(insightsPath, () => {
      asked();
      return new HttpResponse(null, { status: 503 });
    }),
  );
  renderApp('/teacher/classes/one');
  expect(await screen.findByText(he.classAssignments.empty)).toBeVisible();
  expect(screen.queryByText(he.classProgress.loading)).not.toBeInTheDocument();
  expect(asked).not.toHaveBeenCalled();
});

const availabilityPath = '/api/teacher/classes/one/lessons/availability';
const lessonButton = he.classLessons.new.title;

/** Availability answered by `respond`, and how often it was asked for */
const withAvailability = (respond: () => Response | Promise<Response>) => {
  const asked = vi.fn();
  server.use(
    http.get(availabilityPath, () => {
      asked();
      return respond();
    }),
  );
  return asked;
};
const available = (unitId: string) => (): Response =>
  HttpResponse.json({ aiAvailable: true, units: [{ unitId, ageGroups: ['13-15'] }] });

test('a unit with a lesson: the button prepares it, for the unit and the game, asked for once', async () => {
  const asked = withAvailability(available('u2'));
  withInsights(stalledInUnit());
  renderApp('/teacher/classes/one');
  const shown = await card(STALLED_TITLE);
  expect(await shown.findByRole('link', { name: lessonButton })).toHaveAttribute(
    'href',
    '/teacher/classes/one/lessons/new?unitId=u2&stage=3',
  );
  expect(shown.getAllByRole('link')).toHaveLength(1);
  expect(asked).toHaveBeenCalledTimes(1);
});

test.each([
  ['is not available', available('u1')],
  ['is loading', () => delay('infinite').then(available('u2'))],
  ['failed', () => new HttpResponse(null, { status: 503 })],
])('when the lesson %s the button leads to the units', async (_name, respond) => {
  const asked = withAvailability(respond);
  withInsights(stalledInUnit());
  renderApp('/teacher/classes/one');
  const shown = await card(STALLED_TITLE);
  await vi.waitFor(() => {
    expect(asked).toHaveBeenCalledTimes(1);
  });
  expect(shown.getByRole('link', { name: texts.stalledInUnit.button })).toHaveAttribute(
    'href',
    '/teacher/classes/one/units',
  );
  expect(shown.queryByRole('link', { name: lessonButton })).not.toBeInTheDocument();
});

const quiet = states.filter(({ insight }) => insight.action === 'NONE');
const offerLine = 'אפשר להכין שיעור ליחידה "Bullying", מותאם לכיתה שלך.';
/** Availability with these units, in the order they were assigned */
const offering = (aiAvailable: boolean, ...unitIds: string[]) =>
  withAvailability(() =>
    HttpResponse.json({ aiAvailable, units: unitIds.map((unitId) => ({ unitId, ageGroups: ['13-15'] })) }),
  );
const answered = async (asked: ReturnType<typeof withAvailability>) => {
  await vi.waitFor(() => {
    expect(asked).toHaveBeenCalledTimes(1);
  });
};

describe.each(quiet)('$insight.state', ({ insight, title }) => {
  test.each([
    { ai: true, name: 'הכנת שיעור בעזרת AI' },
    { ai: false, name: lessonButton },
  ])('offers a lesson for the first available unit, AI $ai', async ({ ai, name }) => {
    const asked = offering(ai, 'u2');
    withInsights(insight);
    renderApp('/teacher/classes/one');
    const shown = await card(title);
    expect(await shown.findByRole('link', { name })).toHaveAttribute(
      'href',
      '/teacher/classes/one/lessons/new?unitId=u2',
    );
    expect(shown.getByText(offerLine)).toBeVisible();
    expect([...shown.queryAllByRole('button'), ...shown.queryAllByRole('link')]).toHaveLength(1);
    expect(asked).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['there is no available unit', () => HttpResponse.json({ aiAvailable: true, units: [] })],
    ['availability is loading', () => delay('infinite').then(available('u2'))],
    ['availability failed', () => new HttpResponse(null, { status: 503 })],
  ])('has no button when %s', async (_name, respond) => {
    const asked = withAvailability(respond);
    withInsights(insight);
    renderApp('/teacher/classes/one');
    const shown = await card(title);
    await answered(asked);
    expect([...shown.queryAllByRole('button'), ...shown.queryAllByRole('link')]).toHaveLength(0);
    expect(shown.queryByText(/אפשר להכין שיעור/)).not.toBeInTheDocument();
  });
});

test('a unit the class list does not have yet: the button without the line', async () => {
  offering(false, 'u9');
  withInsights(ON_TRACK);
  renderApp('/teacher/classes/one');
  const shown = await card(texts.onTrack.title);
  expect(await shown.findByRole('link', { name: lessonButton })).toBeVisible();
  expect(shown.queryByText(/אפשר להכין שיעור/)).not.toBeInTheDocument();
});

test('a state with a required action and no button stays without one', async () => {
  const asked = offering(true, 'u2');
  withInsights({ state: 'STALLED_SAME_GAME', action: 'DEMONSTRATE_GAME', stage: 3 });
  renderApp('/teacher/classes/one');
  const shown = await card(`בכמה יחידות, לפחות חצי מהתלמידים שהגיעו ל"${game}" לא התקדמו השבוע`);
  await answered(asked);
  expect(shown.queryByRole('link')).not.toBeInTheDocument();
  expect(shown.queryByRole('button')).not.toBeInTheDocument();
});
