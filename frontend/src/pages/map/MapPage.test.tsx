import { STAGES } from '@beesafe/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { localDate } from '../../hooks/use-daily-visit.ts';
import { renderApp } from '../../test/render.tsx';
import { mockStudentApi, READY_UNITS, score } from '../../test/student-api.ts';

const stageButton = (name: RegExp) => screen.findByRole('button', { name });

test('the first visit is QueenB’s onboarding, and the choices are saved together at its end', async () => {
  const api = mockStudentApi();
  const user = userEvent.setup();
  renderApp('/', { role: 'student' });
  const dialog = await screen.findByRole('dialog');
  expect(dialog).toHaveTextContent('היי! אני QueenB.');
  /* The page behind the dialog cannot be reached */
  expect(document.querySelector('main')).toHaveAttribute('inert');

  await user.click(within(dialog).getByRole('button', { name: 'נעים להכיר' }));
  await user.click(within(dialog).getByRole('button', { name: 'ורוד' }));
  expect(within(dialog).getByRole('button', { name: 'ורוד' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(within(dialog).getByRole('button', { name: 'המשך' }));
  await user.click(within(dialog).getByRole('button', { name: 'כתר' }));
  await user.click(within(dialog).getByRole('button', { name: 'המשך' }));
  await user.click(within(dialog).getByRole('button', { name: 'המשך' }));
  /* Only what the player has opened is offered: no XP yet, so no special colour */
  expect(api.changes).toEqual([]);
  await user.click(within(dialog).getByRole('button', { name: 'יוצאות לדרך' }));

  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  expect(api.changes).toHaveLength(1);
  expect(JSON.parse(api.changes[0]?.replace('PATCH /api/me ', '') ?? '')).toMatchObject({
    beeChosen: true,
    beeLook: { color: 'pink', head: 'crown', neck: 'none' },
  });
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

test('a student switches between assigned units and assigned entries do not show sample tags', async () => {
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

  const switchToSecond = await screen.findByRole('button', { name: /בריונות ברשת/ });
  expect(switchToSecond).not.toHaveTextContent('דוגמה');
  expect(switchToSecond).toHaveTextContent('1/4');
  await user.click(switchToSecond);
  expect(await screen.findByRole('heading', { level: 1, name: 'בריונות ברשת' })).toBeInTheDocument();
  expect(api.player.currentUnitId).toBe(second.unit.id);

  const switchBack = screen.getByRole('button', { name: /הזר ברשת/ });
  await user.click(switchBack);
  expect(await screen.findByRole('heading', { level: 1, name: 'הזר ברשת' })).toBeInTheDocument();
  expect(api.player.currentUnitId).toBe(first.unit.id);
});

test('teachers keep the other-units section hidden', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/');
  const heading = await screen.findByRole('heading', { name: 'יחידות נוספות', hidden: true });
  expect(heading.closest('section')).toHaveAttribute('hidden');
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
  renderApp('/');
  await user.click(await screen.findByRole('button', { name: 'פתיחת כל השלבים' }));
  expect(screen.getByRole('button', { name: 'פתיחת כל השלבים' })).toHaveAttribute('aria-pressed', 'true');
  expect(document.querySelector('#toast')).toHaveTextContent('כל השלבים פתוחים להצגה');
  expect(screen.getByRole('button', { name: /שלב 4: נחיל העזרה$/ })).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'איפוס התקדמות' }));
  expect(await screen.findByText('ההתקדמות ביחידה אופסה')).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.queryByText('+40 XP')).not.toBeInTheDocument();
  });

  const meetAgain = screen.getByRole('button', { name: 'להכיר שוב את QueenB' });
  await user.click(meetAgain);
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'נעים להכיר' })).toHaveFocus();
  expect(api.changes).toEqual([
    'PATCH /api/me {"allStagesOpen":true}',
    'DELETE /api/me/units/stranger/progress',
    'PATCH /api/me {"beeChosen":false}',
  ]);
  /* Going through it again; when it closes, focus is back on the button that opened it */
  for (const name of ['נעים להכיר', 'המשך', 'המשך', 'המשך', 'יוצאות לדרך'])
    await user.click(within(dialog).getByRole('button', { name }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  expect(meetAgain).toHaveFocus();
});

test('a current unit that no longer exists gives way to the default unit', async () => {
  mockStudentApi({ player: { beeChosen: true, currentUnitId: 'gone' } });
  renderApp('/');
  expect(await screen.findByRole('heading', { level: 1, name: 'הזר ברשת' })).toBeInTheDocument();
});

test('the closet card says how many special items are open, and “new!” when more opened since the last look', async () => {
  mockStudentApi({ player: { beeChosen: true, closetSeen: 0 }, scores: [score('stranger', 1, 30)] });
  renderApp('/');
  const card = await screen.findByRole('link', { name: /הארון של QueenB.*חדש!/ });
  expect(card).toHaveTextContent('2 מתוך 68 פריטים מיוחדים נפתחו · הבא ב־35 XP');
  expect(card).toHaveAttribute('href', '/closet');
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
