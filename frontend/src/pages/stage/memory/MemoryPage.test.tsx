import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { renderApp } from '../../../test/render.tsx';
import { mockStudentApi, score } from '../../../test/student-api.ts';

/* The unit `stranger` is rich: it plays the content's pairs (6, or 8 in the challenging level). The test unit
   `bully` is in the template and plays its own s5 */

type User = ReturnType<typeof userEvent.setup>;

afterEach(() => {
  vi.restoreAllMocks();
});

const open = async (unitId = 'stranger') => {
  renderApp(`/units/${unitId}/stages/5`);
  return screen.findByRole('button', { name: 'לפרוס את הקלפים' });
};

/** Opens the stage and starts the challenging level, which has no peek */
async function startHard(user: User, unitId = 'stranger') {
  await open(unitId);
  await user.click(screen.getByRole('button', { name: /רמה מאתגרת/ }));
  await user.click(screen.getByRole('button', { name: 'לפרוס את הקלפים' }));
}

const xp = () => document.querySelector('#xp')?.textContent;
const cards = () => [...document.querySelectorAll<HTMLButtonElement>('#grid .mc')];

/** The two cards of pair `id`; they are dealt in a random order, and each carries its pair */
function pair(id: number): [HTMLButtonElement, HTMLButtonElement] {
  const [first, second] = cards().filter((card) => card.dataset.id === String(id));
  if (!first || !second) throw new Error(`No pair ${String(id)}`);
  return [first, second];
}

async function findPair(user: User, id: number) {
  const [first, second] = pair(id);
  await user.click(first);
  await user.click(second);
  await waitFor(() => {
    expect(second).toHaveClass('got');
  });
}

async function findAllPairs(user: User, count: number) {
  for (let id = 0; id < count; id++) await findPair(user, id);
}

test('the brief: QueenB, the two kinds of card, and the levels with their pairs and seconds', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  expect(screen.getByRole('heading', { level: 2, name: 'כל מה שלמדת, על לוח אחד' })).toBeInTheDocument();
  expect(document.querySelector('#brief .qbb')).toBeInTheDocument();
  expect(screen.getByText('קלף מצב')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /רמה בסיסית/ })).toHaveTextContent(
    '6 זוגות · 90 שניות · הצצה בהתחלה',
  );
  expect(screen.getByRole('button', { name: /רמה מאתגרת/ })).toHaveTextContent(
    '8 זוגות · 75 שניות · בלי הצצה',
  );
});

test('the basic level: twelve cards, all shown for a moment, then turned back as the clock starts', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  expect(cards()).toHaveLength(12);
  expect(screen.getByText('0 / 6 זוגות')).toBeInTheDocument();
  const clock = screen.getByRole('progressbar', { name: 'זמן שנותר' });
  expect(clock).toHaveAttribute('aria-valuenow', '90');
  await waitFor(() => {
    expect(cards().filter((card) => card.classList.contains('up'))).toHaveLength(12);
  });
  expect(cards()[0]).toHaveAccessibleName(/^קלף 1, (מצב|מה עושים): /);
  /* While peeking, no card turns */
  await user.click(pair(0)[0]);
  expect(screen.getByText('0 / 6 זוגות')).toBeInTheDocument();
  await waitFor(() => {
    expect(cards().filter((card) => card.classList.contains('up'))).toHaveLength(0);
  });
  expect(cards()[0]).toHaveAccessibleName('קלף 1');
  await waitFor(() => {
    expect(Number(clock.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(90);
  });
});

test('a pair stays open, gives 15 XP and adds its lesson; the next one in a row gives 30', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await startHard(user);
  expect(cards()).toHaveLength(16);
  const [first, second] = pair(0);
  await user.click(first);
  expect(first).toHaveClass('up');
  expect(document.querySelector('#live')).toHaveTextContent(/^(מצב|מה עושים): /);
  await user.click(second);
  await waitFor(() => {
    expect(second).toHaveClass('got');
  });
  expect(first).toHaveAccessibleName(/^קלף \d+, .*, נמצא זוג$/);
  expect(xp()).toBe('15 XP');
  expect(screen.getByText('1 / 8 זוגות')).toBeInTheDocument();
  const [lesson] = within(screen.getByRole('list')).getAllByRole('listitem');
  expect(lesson).toHaveTextContent('שלב 1בקשה לסודיות היא סימן לעצור ולספר.');
  expect(document.querySelector('#live')).toHaveTextContent('נמצא זוג! בקשה לסודיות היא סימן לעצור ולספר.');

  await findPair(user, 1);
  expect(xp()).toBe('45 XP');
  expect(document.querySelector('#combo')).toHaveClass('on');
  expect(document.querySelector('#combo')).toHaveTextContent('רצף ×2');
});

test('two cards that are not a pair shake, turn back, and end the streak', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await startHard(user);
  await findPair(user, 0);
  await findPair(user, 1);
  const [a] = pair(2);
  const [b] = pair(3);
  await user.click(a);
  await user.click(b);
  expect(document.querySelector('#combo')).not.toHaveClass('on');
  await waitFor(() => {
    expect(a).toHaveClass('no');
  });
  expect(document.querySelector('#live')).toHaveTextContent('לא זוג');
  await waitFor(() => {
    expect(a).not.toHaveClass('up');
  });
  expect(b).not.toHaveClass('up');
  expect(xp()).toBe('45 XP');
  /* The next pair starts a new streak: 15 */
  await findPair(user, 2);
  expect(xp()).toBe('60 XP');
});

test('when the time is up the game goes on without the clock, and the end has no bonus for time', async () => {
  const api = mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  const realNow = performance.now.bind(performance);
  let later = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => realNow() + later);
  await startHard(user);
  later = 80_000;
  const dialog = await screen.findByRole('dialog', { name: 'הזמן נגמר' });
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await user.click(within(dialog).getByRole('button', { name: 'להמשיך בלי שעון' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(document.querySelector('#secs')).toHaveTextContent('∞');
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuetext', 'בלי שעון');

  await findAllPairs(user, 8);
  /* 15, then 30 for each of the seven pairs in a row */
  expect(
    await screen.findByText('8 זוגות ב־8 ניסיונות. כתבי את השם שלך, והתעודה מוכנה.'),
  ).toBeInTheDocument();
  expect(xp()).toBe('225 XP');
  await waitFor(() => {
    expect(api.changes).toEqual(['PUT /api/me/scores/stranger/5 {"xp":225}']);
  });
});

test('the last pair ends the game: the seconds left as XP, the score saved, the stage done, the way to the certificate', async () => {
  const api = mockStudentApi({
    player: { beeChosen: true },
    scores: [1, 2, 3, 4].map((stage) => score('stranger', stage as 1 | 2 | 3 | 4, 100)),
  });
  const user = userEvent.setup();
  await startHard(user);
  await findAllPairs(user, 8);
  expect(await screen.findByRole('heading', { name: 'סיימת את "הזר ברשת"' })).toBeInTheDocument();
  const result = document.querySelector('#certSub')?.textContent ?? '';
  const secondsLeft = Number(/ועוד (\d+) שניות על השעון/.exec(result)?.[1]);
  expect(secondsLeft).toBeGreaterThan(0);
  const total = 225 + secondsLeft;
  expect(xp()).toBe(`${String(total)} XP`);
  await waitFor(() => {
    expect(api.changes).toEqual([`PUT /api/me/scores/stranger/5 {"xp":${String(total)}}`]);
  });
  const dots = screen.getByRole('img', { name: 'התקדמות ביחידה: שלב 5 מתוך 5' }).querySelectorAll('i');
  expect([...dots].map((dot) => dot.className)).toEqual(['done', 'done', 'done', 'done', 'done']);
  expect(await screen.findByText(/./, { selector: '#cert .qbe .qbb-say' })).toBeInTheDocument();
  /* The certificate has a page of its own: the link comes when the score is saved and the unit is finished */
  expect(await screen.findByRole('link', { name: 'לתעודה שלי' })).toHaveAttribute(
    'href',
    '/units/stranger/certificate',
  );
  expect(screen.queryByRole('textbox', { name: 'השם שלך' })).not.toBeInTheDocument();
});

test('play again deals a new board, with the XP back to 0', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await startHard(user);
  await findAllPairs(user, 8);
  await user.click(await screen.findByRole('button', { name: 'לשחק שוב' }));
  expect(cards()).toHaveLength(16);
  expect(cards().filter((card) => card.classList.contains('got'))).toHaveLength(0);
  expect(xp()).toBe('0 XP');
  expect(screen.getByText('0 / 8 זוגות')).toBeInTheDocument();
});

test('a unit in the template plays its own pairs, with "situation: response" for a pair without a lesson', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await open('bully');
  expect(screen.getByRole('button', { name: /רמה בסיסית/ })).toHaveTextContent('6 זוגות');
  await user.click(screen.getByRole('button', { name: /רמה מאתגרת/ }));
  await user.click(screen.getByRole('button', { name: 'לפרוס את הקלפים' }));
  expect(
    cards()
      .map((card) => card.querySelector('q')?.textContent)
      .sort(),
  ).toEqual([1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [`מצב ${String(n)}`, `תגובה ${String(n)}`]).sort());
  await findPair(user, 0);
  await findPair(user, 1);
  const [first, second] = within(screen.getByRole('list')).getAllByRole('listitem');
  expect(first).toHaveTextContent('שלב 2שיעור ראשון');
  expect(second).toHaveTextContent('מצב 2: תגובה 2');
});
