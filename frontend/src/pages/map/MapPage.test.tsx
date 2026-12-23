import { STAGES } from '@beesafe/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { localDate } from '../../hooks/use-daily-visit.ts';
import { renderApp, testQueryClient } from '../../test/render.tsx';
import { mockStudentApi, READY_UNITS, score } from '../../test/student-api.ts';

const stageButton = (name: RegExp) => screen.findByRole('button', { name });

test('a student who has not met QueenB yet is sent to her welcome', async () => {
  mockStudentApi();
  const { router } = renderApp('/', { role: 'student' });
  expect(await screen.findByRole('tab', { name: 'צבע' })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe('/welcome');
  expect(document.querySelector('.unit')).toBeNull();
});

test('the map shows the current unit, the stages done with their XP, and the next stage to start', async () => {
  mockStudentApi({
    player: { beeChosen: true, streak: 2, lastVisit: localDate(new Date()) },
    scores: [
      score('stranger', 1, 40),
      score('stranger', 2, 25),
      ...STAGES.map(({ n }) => score('bully', n, 6)),
    ],
  });
  renderApp('/', { role: 'student' });
  expect(await screen.findByRole('heading', { level: 1, name: 'הזר ברשת' })).toBeInTheDocument();
  expect(screen.getByRole('progressbar', { name: 'התקדמות ביחידה' })).toHaveAttribute('aria-valuenow', '2');
  expect(await stageButton(/שלב 1: תיק החקירה · הושלם/)).toBeInTheDocument();
  expect(screen.getByText('+40 XP')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /^התחילי · שלב 3: מכונת הזמן$/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /שלב 4: נחיל העזרה · נעול/ })).toBeInTheDocument();
  expect(screen.getByText('מכונת הזמן מחכה לך')).toBeInTheDocument();
  /* The top bar: every unit's XP, a certificate for the unit whose every stage is done, and the streak */
  expect(document.querySelector('#total')).toHaveTextContent('89');
  expect(document.querySelector('#certs')).toHaveTextContent('1');
  expect(document.querySelector('#streak')).toHaveTextContent('2');
});

test('the student map shows real assignment text', async () => {
  const view = READY_UNITS[0];
  if (!view) throw new Error('Expected the default unit');
  mockStudentApi({
    player: { beeChosen: true },
    units: [
      {
        ...view,
        assignment: { className: 'ח׳3', dueAt: '2026-12-24T12:00:00.000Z' },
      },
    ],
  });
  renderApp('/', { role: 'student' });
  expect(await screen.findByText(/הוקצה לכיתה ח׳3 · עד 24.12/)).toBeInTheDocument();
});

test('a student with no assignments sees the empty map state', async () => {
  mockStudentApi({ player: { beeChosen: true }, units: [] });
  renderApp('/', { role: 'student' });
  expect(await screen.findByRole('heading', { name: 'אין עדיין יחידות משויכות' })).toBeInTheDocument();
  expect(screen.getByText('יחידות שיוקצו לכיתה יופיעו כאן.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /שלב 1/ })).not.toBeInTheDocument();
});

test('a student chooses a unit above the map, and the one map shows its own saved progress', async () => {
  const first = READY_UNITS[0];
  const second = READY_UNITS[1];
  if (!first || !second) throw new Error('Expected two units');
  const assigned = (view: (typeof READY_UNITS)[number]) => ({
    ...view,
    assignment: { className: 'ח׳3', dueAt: null },
  });
  const api = mockStudentApi({
    player: { beeChosen: true, currentUnitId: first.unit.id },
    units: [assigned(first), assigned(second)],
    scores: [score(second.unit.id, 1, 25)],
  });
  const user = userEvent.setup();
  renderApp('/', { role: 'student' });

  const nav = await screen.findByRole('navigation', { name: 'היחידות שלי' });
  const [one, two] = within(nav).getAllByRole('button');
  if (!one || !two) throw new Error('Expected a button for each unit');
  expect(one).toHaveAccessibleName('יחידה 1: הזר ברשת · 0 מתוך 4 שלבים');
  expect(two).toHaveAccessibleName('יחידה 2: בריונות ברשת · 1 מתוך 4 שלבים');
  expect(one).toHaveAttribute('aria-current', 'true');
  expect(two).not.toHaveAttribute('aria-current');
  /* How many there are, and each one's cell as full of honey as it is done */
  expect(within(nav).getByText('2 יחידות')).toBeInTheDocument();
  expect(within(one).getAllByText('0%')).toHaveLength(2);
  expect(within(two).getAllByText('25%')).toHaveLength(2);
  /* The one on the map already: nothing to save */
  await user.click(one);
  expect(api.changes).toEqual([]);

  await user.click(two);
  expect(await screen.findByRole('heading', { level: 1, name: 'בריונות ברשת' })).toBeInTheDocument();
  expect(screen.getByText(second.unit.summary)).toBeInTheDocument();
  expect(screen.queryByText(first.unit.summary)).not.toBeInTheDocument();
  expect(screen.getByRole('progressbar', { name: 'התקדמות ביחידה' })).toHaveAttribute('aria-valuenow', '1');
  expect(await stageButton(/^התחילי · שלב 2/)).toBeInTheDocument();
  expect(document.querySelectorAll('.path')).toHaveLength(1);
  expect(two).toHaveAttribute('aria-current', 'true');
  expect(two).toHaveFocus();
  /* It was done before, not just now */
  expect(document.querySelector('.hex-veil')).toBeNull();

  await user.click(one);
  expect(await screen.findByRole('heading', { level: 1, name: 'הזר ברשת' })).toBeInTheDocument();
  expect(await stageButton(/^התחילי · שלב 1/)).toBeInTheDocument();
  /* Only the choice is saved */
  expect(api.changes).toEqual([
    `PATCH /api/me {"currentUnitId":"${second.unit.id}"}`,
    `PATCH /api/me {"currentUnitId":"${first.unit.id}"}`,
  ]);
});

test('a finished unit says so in the row of units', async () => {
  mockStudentApi({ player: { beeChosen: true }, scores: STAGES.map(({ n }) => score('bully', n, 6)) });
  renderApp('/', { role: 'student' });
  expect(await screen.findByRole('button', { name: 'יחידה 2: בריונות ברשת · הושלמה' })).toBeInTheDocument();
});

test('the unit’s card shows its name, summary and class, and says how far she got to a screen reader only', async () => {
  mockStudentApi({
    player: { beeChosen: true },
    scores: [score('stranger', 1, 40), score('stranger', 2, 25)],
  });
  renderApp('/', { role: 'student' });
  await screen.findByRole('heading', { level: 1, name: 'הזר ברשת' });
  const progress = screen.getByRole('progressbar', { name: 'התקדמות ביחידה' });
  expect(progress).toHaveAttribute('aria-valuenow', '2');
  expect(progress).toHaveAttribute('aria-valuemax', String(STAGES.length));
  expect(progress).toHaveClass('visually-hidden');
  expect(progress).toBeEmptyDOMElement();
  expect(document.querySelector('.unit .hex, .unit-cells, .unit-count')).toBeNull();
  /* The units and QueenB's house in the side column, then the unit's card, and the map under it in the same page:
     nothing scrolls inside it */
  expect(document.querySelectorAll('.unit')).toHaveLength(1);
  const map = document.querySelector('.unit-map');
  expect(map).toContainElement(document.querySelector('.path'));
  expect(map).not.toContainElement(document.querySelector('.unit'));
  expect(map).not.toContainElement(document.querySelector('.house'));
  const side = document.querySelector('.unit')?.previousElementSibling;
  expect(side).toHaveClass('side');
  expect(side?.firstElementChild).toHaveClass('units-card');
  expect(side?.firstElementChild).toContainElement(screen.getByRole('navigation', { name: 'היחידות שלי' }));
  expect(side?.lastElementChild).toHaveClass('house');
  expect(side).not.toContainElement(document.querySelector('.unit-now'));
  expect(document.querySelector('.map-scroll, .ubar')).toBeNull();
  /* The class pill sits in the title row, next to the unit name */
  expect(document.querySelector('.unit-title h1 + .assign')).toBeInTheDocument();
});

test('teachers see one unit, with no row to choose from', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/');
  expect(await screen.findByRole('heading', { level: 1, name: 'הזר ברשת' })).toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: 'היחידות שלי' })).not.toBeInTheDocument();
  /* With no units' card, the honey runs down the unit's own card */
  expect(document.querySelector('.units-card')).toBeNull();
  expect(document.querySelector('.unit > .drip')).toBeInTheDocument();
});

test('the visit is counted with the player’s own date', async () => {
  const api = mockStudentApi({ player: { beeChosen: true } });
  renderApp('/');
  await waitFor(() => {
    expect(api.player.lastVisit).toBe(localDate(new Date()));
  });
  expect(await screen.findByText('יום', { selector: '#streakDays' })).toBeInTheDocument();
});

test('a locked stage shakes and says why; an open one opens its stage', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  const { router } = renderApp('/');
  const locked = await stageButton(/שלב 2: ממלכת הדבורה · נעול/);
  await user.click(locked);
  expect(locked).toHaveClass('shake');
  expect(document.querySelector('#toast')).toHaveTextContent('השלב הזה נפתח אחרי שמסיימים את השלב הקודם');
  expect(router.state.location.pathname).toBe('/');

  await user.click(screen.getByRole('button', { name: /שלב 1: תיק החקירה/ }));
  await waitFor(() => {
    expect(router.state.location.pathname).toBe('/units/stranger/stages/1');
  });
});

test('the tools open every stage, start the unit again, and bring QueenB back', async () => {
  const api = mockStudentApi({ player: { beeChosen: true }, scores: [score('stranger', 1, 40)] });
  const user = userEvent.setup();
  const { router } = renderApp('/');
  await user.click(await screen.findByRole('button', { name: 'פתיחת כל השלבים' }));
  expect(screen.getByRole('button', { name: 'פתיחת כל השלבים' })).toHaveAttribute('aria-pressed', 'true');
  expect(document.querySelector('#toast')).toHaveTextContent('כל השלבים פתוחים להצגה');
  expect(screen.getByRole('button', { name: /שלב 4: נחיל העזרה$/ })).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'איפוס התקדמות' }));
  expect(await screen.findByText('ההתקדמות ביחידה אופסה')).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.queryByText('+40 XP')).not.toBeInTheDocument();
  });

  /* Meeting her again is her welcome from its start; nothing changes until it is gone through */
  await user.click(screen.getByRole('button', { name: 'להכיר שוב את QueenB' }));
  expect(await screen.findByRole('radiogroup', { name: 'השפה של QueenB' })).toBeInTheDocument();
  expect(router.state.location).toMatchObject({ pathname: '/welcome', search: '?tour=1' });
  expect(api.changes).toEqual([
    'PATCH /api/me {"allStagesOpen":true}',
    'DELETE /api/me/units/stranger/progress',
  ]);
});

test('a current unit that no longer exists gives way to the default unit', async () => {
  mockStudentApi({ player: { beeChosen: true, currentUnitId: 'gone' } });
  renderApp('/');
  expect(await screen.findByRole('heading', { level: 1, name: 'הזר ברשת' })).toBeInTheDocument();
});

test('the way to QueenB’s closet is in the header, and says “new!” when items opened since the last look', async () => {
  mockStudentApi({ player: { beeChosen: true, closetSeen: 0 }, scores: [score('stranger', 1, 30)] });
  renderApp('/');
  const link = await screen.findByRole('link', { name: 'הארון של QueenB · חדש!' });
  expect(link).toHaveAttribute('href', '/closet');
  expect(link.closest('header')).not.toBeNull();
});

test('QueenB’s house says how many special items are open, and “new!” when more opened since the last look', async () => {
  mockStudentApi({ player: { beeChosen: true, closetSeen: 0 }, scores: [score('stranger', 1, 30)] });
  renderApp('/');
  const house = await screen.findByRole('link', { name: /^הארון של QueenB ?חדש!/ });
  expect(house).toHaveClass('house');
  expect(house).toHaveTextContent('2 מתוך 68 פריטים מיוחדים נפתחו · הבא ב־35 XP');
  expect(house).toHaveTextContent('30 XP');
  expect(house).toHaveAttribute('href', '/closet');
});

test('the closet’s way has no “new!” once every open item was seen', async () => {
  mockStudentApi({ player: { beeChosen: true, closetSeen: 2 }, scores: [score('stranger', 1, 30)] });
  renderApp('/');
  expect(await screen.findByRole('link', { name: 'הארון של QueenB' })).toHaveAttribute('href', '/closet');
});

test('a unit is finished when its last missing stage is done: QueenB says so, and no stage is next', async () => {
  mockStudentApi({
    player: { beeChosen: true },
    scores: STAGES.map(({ n }) => score('stranger', n, 10)),
  });
  renderApp('/');
  expect(await screen.findByText('סיימת את כל היחידה!')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /התחילי/ })).not.toBeInTheDocument();
  expect(document.querySelector('#certs')).toHaveTextContent('1');
});

test('the path is read from the first stage to the certificate, and each stage says what it is about', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/', { role: 'student' });
  const first = await stageButton(/שלב 1: תיק החקירה/);
  expect(first).toHaveAccessibleDescription('הבנת הבעיה חקירה בטלפון');
  const names = [...document.querySelectorAll('.node')].map((node) => node.getAttribute('aria-label') ?? '');
  expect(names).toHaveLength(STAGES.length + 1);
  expect(names[0]).toContain('שלב 1');
  expect(names.at(-1)).toContain('התעודה');
});

test('a stage finished since the map was last seen plays its change once, and the next one opens', async () => {
  const scrolled = vi.spyOn(Element.prototype, 'scrollTo');
  const queryClient = testQueryClient();
  mockStudentApi({ player: { beeChosen: true } });
  const { router } = renderApp('/', { role: 'student', queryClient });
  await stageButton(/^התחילי · שלב 1/);
  /* The first look at the map has nothing to compare with */
  expect(document.querySelector('.hex-veil')).toBeNull();

  /* The page opens at its top, with the first stage: nothing moves it by itself */
  expect(scrolled).not.toHaveBeenCalled();
  await act(() => router.navigate('/closet'));
  mockStudentApi({ player: { beeChosen: true }, scores: [score('stranger', 1, 40)] });
  await act(() => router.navigate('/'));
  const next = await stageButton(/^התחילי · שלב 2/);
  expect(next.querySelector('.hex-veil')).not.toBeNull();

  await act(() => router.navigate('/closet'));
  await act(() => router.navigate('/'));
  expect((await stageButton(/^התחילי · שלב 2/)).querySelector('.hex-veil')).toBeNull();
});

test('the student is greeted by her own name, and her bee’s name is on the house', async () => {
  mockStudentApi({ player: { beeChosen: true, beeName: 'זוזו' } });
  renderApp('/', { role: 'student' });
  expect(await screen.findByText('שלום, Student!')).toBeVisible();
  expect(document.querySelector('.hive-name')).toHaveTextContent('זוזו');
});

test('a bee with no name of her own is QueenB on the house', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/', { role: 'student' });
  await screen.findByText('שלום, Student!');
  expect(document.querySelector('.hive-name')).toHaveTextContent('QueenB');
});
