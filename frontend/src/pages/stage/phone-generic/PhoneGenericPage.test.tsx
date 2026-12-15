import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { UNLOCK_DELAY_MS } from '../../../hooks/use-stage-progress.ts';
import { renderApp } from '../../../test/render.tsx';
import { mockStudentApi, score } from '../../../test/student-api.ts';

/* The test unit `bully` is in the template: its clues are "הודעה חשודה 1…6", two in each app, and before each of an
   app's first clues one of its safe messages ("הודעה רגילה 1…4") */

const open = async (path = '/units/bully/stages/1') => {
  renderApp(path);
  return screen.findByRole('button', { name: 'פתחי את הטלפון' });
};

const xp = () => document.querySelector('#xp')?.textContent;
/* The chat's name has its badge after it ("צ'אט3") */
const app = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

/** Opens each app and taps its clues */
async function findAllClues(user: ReturnType<typeof userEvent.setup>) {
  for (const name of ["צ'אט", 'קבוצה', 'התראות']) {
    await user.click(app(name));
    for (const clue of screen.getAllByRole('button', { name: /^הודעה חשודה/ })) await user.click(clue);
    await user.click(screen.getByRole('button', { name: 'חזרה למסך הבית' }));
  }
}

test('the brief: QueenB, the unit’s case, the number of clues, and the level to choose', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  expect(screen.getByText('בואי נחקור יחד את הטלפון. כל רמז חשוב!')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 2, name: 'מה קרה לרון?' })).toBeInTheDocument();
  expect(screen.getByText('רון מקבל הודעות פוגעות בקבוצת הכיתה.')).toBeInTheDocument();
  expect(document.querySelector('.mission b')).toHaveTextContent('6');
  const easy = screen.getByRole('button', { name: /רמה בסיסית/ });
  const hard = screen.getByRole('button', { name: /רמה מאתגרת/ });
  expect(easy).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(hard);
  expect(hard).toHaveAttribute('aria-pressed', 'true');
  expect(easy).toHaveAttribute('aria-pressed', 'false');
});

test('the phone: three apps, the clues among ordinary messages; an ordinary one is only explained in the basic level', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  expect(screen.getByText('0 / 6 ראיות')).toBeInTheDocument();
  await user.click(app("צ'אט"));
  const messages = screen.getAllByRole('button', { name: /^הודעה/ });
  expect(messages.map((message) => message.firstChild?.textContent)).toEqual([
    'הודעה רגילה 1',
    'הודעה חשודה 1',
    'הודעה רגילה 4',
    'הודעה חשודה 2',
  ]);
  await user.click(screen.getByRole('button', { name: /הודעה רגילה 1/ }));
  await waitFor(() => {
    expect(document.querySelector('#toast')).toHaveTextContent('זה נראה תקין. הסבר 1');
  });
  expect(xp()).toBe('0 XP');
  expect(screen.getByRole('button', { name: 'רמז' })).toBeEnabled();
});

test('a clue is stamped, counted and put on the board, with 20 XP; tapped again it counts nothing', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  await user.click(app("צ'אט"));
  const clue = screen.getByRole('button', { name: /הודעה חשודה 1/ });
  await user.click(clue);
  expect(clue).toHaveClass('got');
  expect(within(clue).getByText('ראיה')).toBeInTheDocument();
  expect(screen.getByText('1 / 6 ראיות')).toBeInTheDocument();
  expect(document.querySelector('#toast')).toHaveTextContent('ראיה! ראיה 1כי 1');
  expect(xp()).toBe('20 XP');
  await waitFor(() => {
    expect(document.querySelector('.slot.full')).toHaveTextContent('ראיה 1כי 1');
  });
  await user.click(clue);
  expect(screen.getByText('1 / 6 ראיות')).toBeInTheDocument();
  expect(xp()).toBe('20 XP');
});

test('a message is tapped with the keyboard too', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  await user.click(app('קבוצה'));
  screen.getByRole('button', { name: /הודעה חשודה 3/ }).focus();
  await user.keyboard('{Enter}');
  expect(screen.getByText('1 / 6 ראיות')).toBeInTheDocument();
});

test('the challenging level: no hint, and an ordinary message takes 5 XP', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await open();
  await user.click(screen.getByRole('button', { name: /רמה מאתגרת/ }));
  await user.click(screen.getByRole('button', { name: 'פתחי את הטלפון' }));
  expect(screen.getByRole('button', { name: 'רמז' })).toBeDisabled();
  await user.click(app("צ'אט"));
  await user.click(screen.getByRole('button', { name: /הודעה חשודה 1/ }));
  await user.click(screen.getByRole('button', { name: /הודעה רגילה 1/ }));
  expect(xp()).toBe('15 XP');
  expect(document.querySelector('#toast')).toHaveTextContent('לא ראיה');
});

test('the hint lights up the app of the next clue, then the clue itself', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  await user.click(screen.getByRole('button', { name: 'רמז' }));
  expect(document.querySelector('[data-app="chat"] .ic')).toHaveClass('glow');
  await user.click(app("צ'אט"));
  await user.click(screen.getByRole('button', { name: 'רמז' }));
  expect(screen.getByRole('button', { name: /הודעה חשודה 1/ })).toHaveClass('glow');
});

test('all six clues: the pattern, the lesson, the XP saved, the next stage, and the items the XP opened', async () => {
  const api = mockStudentApi({ player: { beeChosen: true }, scores: [score('stranger', 1, 10)] });
  const user = userEvent.setup();
  await user.click(await open());
  await findAllClues(user);
  expect(screen.getByText('6 / 6 ראיות')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'רמז' })).toBeDisabled();

  expect(await screen.findByRole('heading', { name: 'זה הדפוס' })).toBeInTheDocument();
  expect(screen.getByText('לעג')).toBeInTheDocument();
  expect(document.querySelectorAll('#chain .link')).toHaveLength(4);
  expect(screen.getByText('מילים יכולות לפגוע.')).toBeInTheDocument();
  /* 6 clues × 20 + 50 */
  expect(document.querySelector('#xpEnd')).toHaveTextContent('170 XP');
  expect(xp()).toBe('170 XP');
  expect(screen.getByRole('link', { name: 'לשלב 2: ממלכת הדבורה' })).toHaveAttribute(
    'href',
    '/units/bully/stages/2',
  );
  expect(document.querySelector('#reveal .tomap')).toHaveAttribute('href', '/');
  await waitFor(() => {
    expect(api.changes).toEqual(['PUT /api/me/scores/bully/1 {"xp":170}']);
  });
  expect(await screen.findByText(/./, { selector: '#reveal .qbe .qbb-say' })).toBeInTheDocument();
  /* The items are offered a moment after the save */
  expect(
    await screen.findByRole('dialog', { name: 'פריט חדש נפתח' }, { timeout: UNLOCK_DELAY_MS + 1000 }),
  ).toBeInTheDocument();
});

test('play again starts over without the brief', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  await findAllClues(user);
  await user.click(await screen.findByRole('button', { name: 'לשחק שוב' }));
  expect(screen.getByText('0 / 6 ראיות')).toBeInTheDocument();
  expect(xp()).toBe('0 XP');
  expect(screen.queryByRole('button', { name: 'פתחי את הטלפון' })).not.toBeInTheDocument();
});
