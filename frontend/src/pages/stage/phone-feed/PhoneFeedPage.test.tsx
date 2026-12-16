import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { UNLOCK_DELAY_MS } from '../../../hooks/use-stage-progress.ts';
import { renderApp } from '../../../test/render.tsx';
import { mockStudentApi } from '../../../test/student-api.ts';

/* The test unit `feed` plays this page, with the story of content/he/phone-feed.ts: ten clues, six in Pixo */

type User = ReturnType<typeof userEvent.setup>;

const open = async () => {
  renderApp('/units/feed/stages/1');
  return screen.findByRole('button', { name: 'להדליק את הטלפון' });
};

const xp = () => document.querySelector('#xp')?.textContent;
const counter = () => document.querySelector('#cn')?.textContent;
/** An app on the home screen. Its name can have its badge after it ("פיקסו12"), and Pixo is in the dock too */
function app(name: string) {
  const [first] = screen.getAllByRole('button', { name: new RegExp(`^${name}`) });
  if (!first) throw new Error(`No app ${name}`);
  return first;
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
/** The button of a post: each post has "behind the scenes" and "why am I seeing this?" */
function postButton(name: string, post: number) {
  const found = screen.getAllByRole('button', { name })[post];
  if (!found) throw new Error(`No "${name}" on post ${String(post)}`);
  return found;
}
const BEHIND = 'מאחורי הקלעים';
const WHY = 'למה אני רואה את זה?';

/** Finds the six clues in Pixo: four in the feed, one on Noa's profile and one in her activity */
async function findSixClues(user: User) {
  await user.click(app('פיקסו'));
  await user.click(button(/^ממומן/));
  await user.click(postButton(BEHIND, 0));
  await user.click(button(/^מחוץ לפריים/));
  /* The first post is turned, so its button is "back to the post": the travel post's is the second */
  await user.click(postButton(BEHIND, 1));
  await user.click(button(/^לפני הפילטר/));
  await user.click(postButton(WHY, 2));
  await user.click(button(/כי עצרת 8 שניות/));
  await user.click(button('הפרופיל שלי'));
  await user.click(button(/6 פוסטים מוסתרים/));
  await user.click(button('פעילות'));
  await user.click(button(/בדקת את הפעילות 52 פעמים/));
}

test('the brief: the case file, the ten clues, and how many each level needs', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  expect(screen.getByRole('heading', { level: 2, name: 'הטלפון של נוי' })).toBeInTheDocument();
  expect(screen.getByText('22 באוגוסט')).toBeInTheDocument();
  expect(document.querySelector('.mission b')).toHaveTextContent('10');
  expect(button(/רמה בסיסית/)).toHaveTextContent('צריך 6 ראיות');
  expect(button(/רמה מאתגרת/)).toHaveTextContent('צריך 8');
});

test('the basic level opens on the home screen, with a hint, and needs six clues', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  expect(app('פיקסו')).toBeInTheDocument();
  expect(button('רמז')).toBeInTheDocument();
  expect(counter()).toBe('0/10');
  expect(button('לתיקון הפיד (עוד 6)')).toBeDisabled();
});

test('the lock screen: a wrong code shakes and clears, the birthday opens the phone for 30 XP', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await open();
  await user.click(button(/רמה מאתגרת/));
  await user.click(button('להדליק את הטלפון'));
  expect(screen.queryByRole('button', { name: 'רמז' })).not.toBeInTheDocument();
  expect(button('לתיקון הפיד (עוד 8)')).toBeDisabled();
  for (const key of '1111') await user.click(button(key));
  expect(document.querySelector('#pin')).toHaveClass('bad');
  expect(document.querySelector('#toast')).toHaveTextContent('קוד שגוי');
  await waitFor(() => {
    expect(document.querySelectorAll('#pin i.on')).toHaveLength(0);
  });
  for (const key of '2208') await user.click(button(key));
  expect(document.querySelector('#toast')).toHaveTextContent('הטלפון נפתח!');
  expect(xp()).toBe('30 XP');
  /* After a moment, the home screen */
  expect(await screen.findAllByRole('button', { name: /^פיקסו/ })).not.toHaveLength(0);
});

test('a post turns to what is behind it and back, and tells why it is in the feed', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  await user.click(app('פיקסו'));
  const behind = postButton(BEHIND, 0);
  await user.click(behind);
  expect(document.querySelector('#pi0')).toHaveClass('flip');
  expect(behind).toHaveTextContent('חזרה לפוסט');
  await user.click(behind);
  expect(document.querySelector('#pi0')).not.toHaveClass('flip');

  expect(screen.queryByRole('button', { name: /כי את עוקבת/ })).not.toBeInTheDocument();
  await user.click(postButton(WHY, 0));
  expect(button(/כי את עוקבת אחרי החשבון הזה/)).toBeVisible();
});

test('a clue is stamped and flies to the counter, with 20 XP; tapped again it is already found', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  await user.click(app('פיקסו'));
  const ad = button(/^ממומן/);
  await user.click(ad);
  expect(ad).toHaveClass('got');
  expect(within(ad).getByText('ראיה')).toBeInTheDocument();
  expect(document.querySelector('#toast')).toHaveTextContent('ראיה! פרסומת בתחפושת');
  expect(xp()).toBe('20 XP');
  await waitFor(() => {
    expect(counter()).toBe('1/10');
  });
  await user.click(ad);
  expect(document.querySelector('#toast')).toHaveTextContent('כבר נמצאפרסומת בתחפושת');
  expect(counter()).toBe('1/10');
  expect(xp()).toBe('20 XP');
});

test('an ordinary item is explained in the basic level, and costs nothing', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  await user.click(app('פיקסו'));
  await user.click(button(/^צולם פעם אחת/));
  expect(document.querySelector('#toast')).toHaveTextContent(
    'זה נראה רגיללא כל פוסט ערוך. הפוסט של עדי אמיתי.',
  );
  expect(xp()).toBe('0 XP');
});

test('in the challenging level an ordinary item takes 5 XP', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await open();
  await user.click(button(/רמה מאתגרת/));
  await user.click(button('להדליק את הטלפון'));
  for (const key of '2208') await user.click(button(key));
  await screen.findAllByRole('button', { name: /^פיקסו/ });
  await user.click(app('פיקסו'));
  await user.click(button(/^צולם פעם אחת/));
  expect(document.querySelector('#toast')).toHaveTextContent('לא ראיה');
  expect(xp()).toBe('25 XP');
});

test('the hint lights up the app of the next clue, then the button that shows it', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  await user.click(button('רמז'));
  expect(document.querySelector('[data-app="pixo"] .ic')).toHaveClass('glow');
  await user.click(app('פיקסו'));
  await user.click(button('רמז'));
  /* The first clue is behind the first post */
  expect(document.querySelector('[data-bts="0"]')).toHaveClass('glow');
});

test('the evidence board: focus goes into it, Escape closes it and focus comes back', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  const board = button('לוח ראיות');
  await user.click(board);
  const drawer = screen.getByRole('complementary', { name: 'לוח ראיות' });
  expect(drawer).toHaveClass('on');
  expect(within(drawer).getByRole('button', { name: 'סגירה' })).toHaveFocus();
  expect(within(drawer).getByText('עוד לא נמצאו ראיות.')).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(drawer).not.toHaveClass('on');
  expect(board).toHaveFocus();
});

test('six clues open fixing the feed: harmful actions make it worse, the end rates it and saves the XP', async () => {
  const api = mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await user.click(await open());
  await findSixClues(user);
  const toFix = await screen.findByRole('button', { name: 'לתיקון הפיד' });
  expect(toFix).toBeEnabled();
  expect(xp()).toBe('120 XP');

  await user.click(button('לוח ראיות'));
  expect(document.querySelectorAll('#ev .evc')).toHaveLength(6);
  expect(screen.getByText('6 מתוך 10 · צריך 6')).toBeInTheDocument();
  await user.keyboard('{Escape}');

  await user.click(toFix);
  expect(screen.getByRole('heading', { name: 'לתקן את הפיד של נוי' })).toBeInTheDocument();
  expect(document.querySelector('#mval')).toHaveTextContent('25%');
  const done = button('זה הפיד החדש של נוי');
  expect(done).toBeDisabled();

  const more = button(/לעקוב אחרי עוד חשבונות מושלמים/);
  await user.click(more);
  expect(more).toHaveAttribute('aria-pressed', 'true');
  expect(document.querySelector('#mval')).toHaveTextContent('10%');
  expect(document.querySelector('#tlmsg')).toHaveTextContent('זה דווקא מחמיר: עוד השוואה');
  await user.click(more);

  for (const action of [/להשתיק 4 חשבונות/, /ציור ובישול/, /להסתיר את מספרי הלייקים/, /לדבר עם עדי/])
    await user.click(button(action));
  expect(document.querySelector('#mval')).toHaveTextContent('90%');
  expect(document.querySelector('#mlab')).toHaveTextContent('פיד שעושה טוב');
  expect(document.querySelector('#tlmsg')).toHaveTextContent('הפיד של נוי במקום טוב');
  expect(done).toBeEnabled();

  await user.click(done);
  expect(done).toBeDisabled();
  expect(screen.getByRole('heading', { name: 'מה שרואים בפיד הוא לא כל האמת' })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'דירוג: כוכב אחד מתוך 3' })).toBeInTheDocument();
  expect(document.querySelector('#lead')).toHaveTextContent('מצאת 6 מתוך 10 ראיות.');
  /* 6 clues × 20, and 30 + 5 for each of the four helpful actions */
  expect(document.querySelector('#xpEnd')).toHaveTextContent('170 XP');
  expect(xp()).toBe('170 XP');
  await waitFor(() => {
    expect(api.changes).toEqual(['PUT /api/me/scores/feed/1 {"xp":170}']);
  });
  expect(screen.getByRole('link', { name: /^לשלב 2/ })).toHaveAttribute('href', '/units/feed/stages/2');
  /* 170 XP opens QueenB's first items, a moment after the save */
  expect(
    await screen.findByRole('dialog', { name: 'פריט חדש נפתח' }, { timeout: UNLOCK_DELAY_MS + 1000 }),
  ).toBeInTheDocument();
});
