import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { UNLOCK_DELAY_MS } from '../../../hooks/use-stage-progress.ts';
import { renderApp } from '../../../test/render.tsx';
import { mockStudentApi, type StudentApiOptions } from '../../../test/student-api.ts';
import { itemId } from './case-items.ts';

/* The test unit `stranger` is rich, so it plays this page, with the story of content/he/phone-investigation.ts */

type User = ReturnType<typeof userEvent.setup>;

const ADD = 'הוספה ללוח החקירה';
const ADDED = 'נוסף ללוח';
const PROFILE = itemId.myProfile();
const KNOW = itemId.noteEntry('diary', 2);
const BIRTHDAY = itemId.instagramPost(0);
const BIRTHDAY_MESSAGE = itemId.message('dani', 2, 0);
const BULLY = itemId.message('class', 0, 0);
const SAD = itemId.noteEntry('diary', 1);

const button = (name: string | RegExp) => screen.getByRole('button', { name });
/** An app on the home screen. Its name can have its badge after it ("הודעות3"), and some are in the dock too */
function app(name: string) {
  const [first] = screen.getAllByRole('button', { name: new RegExp(`^${name}`) });
  if (!first) throw new Error(`No app ${name}`);
  return first;
}
const xp = () => document.querySelector('#xp')?.textContent;
/** The line under "links" about the last step */
const linkStatus = () => document.querySelector('#linkEditor .link-status');
const cards = () => [...document.querySelectorAll<HTMLElement>('#cards .evidence')];
/** The ＋ of the item whose text is `text` */
function addButton(text: string) {
  const item = screen.getByText(text).closest('[data-item]');
  if (!(item instanceof HTMLElement)) throw new Error(`No item ${text}`);
  return within(item).getByRole('button', { name: ADD });
}
/** The board's card that shows `text` */
function card(text: string) {
  const found = cards().find((each) => each.querySelector('p')?.textContent.includes(text));
  if (!(found instanceof HTMLElement)) throw new Error(`No card ${text}`);
  return found;
}
/** A button that opens a screen, by what it opens */
function goButton(app: string, arg: string) {
  const found = document.querySelector(`#view [data-go="${app}"][data-arg="${arg}"]`);
  if (!(found instanceof HTMLElement)) throw new Error(`No way to ${app} ${arg}`);
  return found;
}
const savedBoards = (changes: readonly string[]) =>
  changes
    .filter((change) => change.startsWith('PUT /api/me/units/stranger/state/case '))
    .map((change) => (JSON.parse(change.slice(change.indexOf(' {'))) as { value: unknown }).value);

async function open(options: StudentApiOptions = {}) {
  const api = mockStudentApi({ player: { beeChosen: true }, ...options });
  renderApp('/units/stranger/stages/1');
  await screen.findByRole('button', { name: 'התחלת החקירה' });
  return api;
}

async function start(user: User, level: 'easy' | 'hard' = 'easy') {
  if (level === 'hard') await user.click(button(/^רמה מאתגרת/));
  await user.click(button('התחלת החקירה'));
}

/** Noa's public profile photo and the diary entry about Dani knowing her school: the two items of a link */
async function collectProfileAndDiary(user: User) {
  await user.click(app('פיקסו'));
  await user.click(addButton('נועה 🌸'));
  await user.click(button('מסך הבית'));
  await user.click(app('פתקים'));
  await user.click(goButton('notes', 'diary'));
  await user.click(addButton('דני הזכיר שם הבית ספר לא זכור לי שסיפרתי לו'));
}

test('the brief: Talia’s message, Noa’s file with her birthday, and the steps', async () => {
  await open();
  expect(screen.getByRole('heading', { level: 2, name: '🔍 הטלפון של נועה' })).toBeInTheDocument();
  expect(screen.getByText('הודעה חדשה מטליה:')).toBeInTheDocument();
  expect(screen.getByText('14 במרץ')).toBeInTheDocument();
  expect(screen.getAllByRole('listitem')).toHaveLength(4);
  expect(button(/^רמה בסיסית/)).toHaveTextContent('הטלפון פתוח');
});

test('the basic level opens on the home screen, with an empty board and no links yet', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  expect(app('הודעות')).toBeInTheDocument();
  expect(document.querySelector('#linkCount')).toHaveTextContent('0/3 קשרים');
  expect(screen.getByText('גררי לכאן הודעות, תמונות ופרטים מכל אפליקציה')).toBeInTheDocument();
  expect(xp()).toBe('0 XP');
});

test('the lock screen: a wrong code shakes and clears, the birthday opens the phone for 30 XP', async () => {
  await open();
  const user = userEvent.setup();
  await start(user, 'hard');
  for (const key of '1111') await user.click(button(key));
  expect(document.querySelector('#pin')).toHaveClass('bad');
  expect(document.querySelector('#toast')).toHaveTextContent('קוד שגוי');
  await waitFor(() => {
    expect(document.querySelectorAll('#pin i.on')).toHaveLength(0);
  });
  await user.click(button('1'));
  await user.click(button('מחיקה'));
  expect(document.querySelectorAll('#pin i.on')).toHaveLength(0);
  for (const key of '1403') await user.click(button(key));
  /* QueenB's greeting is a status too, so the toast is found by its own id */
  expect(document.querySelector('#toast')).toHaveTextContent('הטלפון נפתח!');
  expect(xp()).toBe('30 XP');
  expect(await screen.findAllByRole('button', { name: /^הודעות/ })).not.toHaveLength(0);
});

test('a screen that changes takes focus when the old one had it, since the button pressed is gone', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  app('הודעות').focus();
  await user.keyboard('{Enter}');
  expect(screen.getByText('5 שיחות')).toBeInTheDocument();
  expect(document.querySelector('#view')).toHaveFocus();
  /* A screen changed from outside it does not take focus */
  await user.click(button('רמז'));
  await user.click(button('מסך הבית'));
  expect(document.querySelector('#view')).not.toHaveFocus();
});

test('an item goes on the board with where and when it is from, once, and the board is saved', async () => {
  const api = await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('הודעות'));
  await user.click(goButton('msgs', 'dani'));
  const add = addButton('ראיתי שיום ההולדת שלך ב־14 במרץ, מזל טוב באיחור!');
  await user.click(add);
  expect(add).toBeDisabled();
  expect(add).toHaveAccessibleName(ADDED);
  const [only] = cards();
  expect(only?.querySelector('small')).toHaveTextContent('הודעות · דני 20.11');
  expect(only?.querySelector('p')?.textContent).toBe(
    'ראיתי שיום ההולדת שלך ב־14 במרץ, מזל טוב באיחור!\n18:00',
  );
  await waitFor(() => {
    expect(savedBoards(api.changes)).toEqual([{ version: 1, cards: [BIRTHDAY_MESSAGE], links: [] }]);
  });

  /* Taken off, it can be added again */
  await user.click(within(card('ראיתי שיום')).getByRole('button', { name: 'הסרה' }));
  expect(cards()).toHaveLength(0);
  expect(addButton('ראיתי שיום ההולדת שלך ב־14 במרץ, מזל טוב באיחור!')).toBeEnabled();
});

test('two cards that make a pair: a wrong explanation is refused, the right one makes a link for 30 XP', async () => {
  const api = await open();
  const user = userEvent.setup();
  await start(user);
  await collectProfileAndDiary(user);
  await user.click(within(card('נועה 🌸')).getByRole('button', { name: 'קישור' }));
  expect(linkStatus()).toHaveTextContent('בחרי פריט שני');
  expect(card('נועה 🌸')).toHaveClass('selected');
  await user.click(within(card('דני הזכיר')).getByRole('button', { name: 'קישור' }));
  expect(screen.getByRole('heading', { name: 'מה הקשר בין הפריטים?' })).toBeInTheDocument();
  expect(screen.getAllByRole('radio')).toHaveLength(4);

  await user.click(screen.getByRole('radio', { name: 'התמונה מוכיחה את זהותו של דני.' }));
  await user.click(button('בדיקת הקשר'));
  expect(screen.getByText('שגיאה: ההסבר אינו נכון. נסי שוב.')).toBeInTheDocument();
  expect(xp()).toBe('0 XP');

  await user.click(screen.getByRole('radio', { name: /^סמל בית הספר בתמונה/ }));
  await user.click(button('בדיקת הקשר'));
  expect(linkStatus()).toHaveTextContent('כל הכבוד!');
  expect(xp()).toBe('30 XP');
  expect(document.querySelector('#linkCount')).toHaveTextContent('1/3 קשרים');
  expect(document.querySelectorAll('#links .linked')).toHaveLength(1);
  expect(within(card('נועה 🌸')).getByRole('button', { name: 'הסרה' })).toBeDisabled();
  await waitFor(() => {
    expect(savedBoards(api.changes).at(-1)).toEqual({
      version: 1,
      cards: [PROFILE, KNOW],
      links: [{ a: PROFILE, b: KNOW }],
    });
  });

  /* The same pair again */
  await user.click(within(card('דני הזכיר')).getByRole('button', { name: 'קישור' }));
  await user.click(within(card('נועה 🌸')).getByRole('button', { name: 'קישור' }));
  expect(linkStatus()).toHaveTextContent('כבר גילית את הקשר הזה.');
});

test('two cards that make no pair, and a card picked twice', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('פיקסו'));
  await user.click(addButton('נועה 🌸'));
  await user.click(goButton('pixo', 'dani'));
  await user.click(addButton('מחפש חברים לשחק איתם ערב־ערב'));
  const [first, second] = cards();
  if (!first || !second) throw new Error('Two cards');
  await user.click(within(first).getByRole('button', { name: 'קישור' }));
  await user.click(within(first).getByRole('button', { name: 'קישור' }));
  expect(linkStatus()).toHaveTextContent('הבחירה בוטלה');
  await user.click(within(first).getByRole('button', { name: 'קישור' }));
  await user.click(within(second).getByRole('button', { name: 'קישור' }));
  expect(linkStatus()).toHaveTextContent('שגיאה: לא נמצא קשר בין שני הפריטים');
});

test('QueenB asks about a pair with one item on the board', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  expect(document.querySelector('#beeQuestion')).toHaveTextContent('מה נרצה לגלות על הקשר?');
  await user.click(button('רמז'));
  expect(document.querySelector('#beeQuestion')).toHaveTextContent('נסי לחבר שני פריטים');
  await user.click(app('פיקסו'));
  await user.click(addButton('נועה 🌸'));
  await user.click(button('שאלה מנחה'));
  expect(document.querySelector('#beeQuestion')).toHaveTextContent('מה אפשר ללמוד מתמונה תמימה?');
});

test('the guiding question is also said by QueenB’s bee, in a bubble with the hint look', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await screen.findByRole('button', { name: 'לדבר עם QueenB' });
  await user.click(button('רמז'));
  const bubble = await screen.findByText('נסי לחבר שני פריטים ולחשוב מה הם מלמדים יחד.', {
    selector: '.bd-say',
  });
  expect(bubble).toHaveClass('hint');
});

test('the witnesses: an answer goes on the board, and Escape brings focus back to the phone’s buttons', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  const witnesses = button('חקירת עדים');
  await user.click(witnesses);
  const panel = screen.getByRole('region', { name: 'חקירת עדים' });
  expect(document.querySelector('#view')).not.toBeVisible();
  await user.click(within(panel).getByRole('button', { name: 'אמא של נועה' }));
  expect(within(panel).getByRole('button', { name: 'אמא של נועה' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(within(panel).getByRole('button', { name: 'האם את מכירה את דני?' }));
  const add = within(panel).getByRole('button', { name: `＋ ${ADD}` });
  await user.click(add);
  expect(add).toHaveTextContent(`✓ ${ADDED}`);
  expect(card('האם את מכירה את דני?').querySelector('small')).toHaveTextContent('עדות · אמא של נועה');

  within(panel).getByRole('button', { name: 'האם את יודעת מה קרה?' }).focus();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('region', { name: 'חקירת עדים' })).not.toBeInTheDocument();
  expect(document.querySelector('#view')).toBeVisible();
  expect(witnesses).toHaveFocus();
});

test('the image search finds Dani’s photo elsewhere, once his profile was seen', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('חיפוש תמונה'));
  expect(screen.getByText(/^טיפ:/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'תמונת הפרופיל של דני' })).not.toBeInTheDocument();
  await user.click(button('שקיעה בים'));
  /* Two of Noa's photos are the same drawing; only the one chosen is pressed */
  expect(button('שקיעה בים')).toHaveAttribute('aria-pressed', 'true');
  expect(button('עננים בשמיים')).toHaveAttribute('aria-pressed', 'false');
  expect(await screen.findByText('לא נמצאו התאמות', {}, { timeout: 3000 })).toBeInTheDocument();

  await user.click(button('מסך הבית'));
  await user.click(app('פיקסו'));
  await user.click(goButton('pixo', 'dani'));
  await user.click(button('מסך הבית'));
  await user.click(app('חיפוש תמונה'));
  const dani = button('תמונת הפרופיל של דני');
  await user.click(dani);
  expect(dani).toHaveAttribute('aria-pressed', 'true');
  expect(document.querySelector('.scan-line')).toBeInTheDocument();
  expect(await screen.findByText('נמצאו 14 התאמות', {}, { timeout: 3000 })).toBeInTheDocument();
  await user.click(addButton('"Junior Headset | Summer Campaign", פרסומת של חברת אוזניות'));
  expect(card('תוצאה דומה')).toBeInTheDocument();

  /* Back in the search later, the matches are still there */
  await user.click(button('מסך הבית'));
  await user.click(app('חיפוש תמונה'));
  expect(screen.getByText('נמצאו 14 התאמות')).toBeInTheDocument();
});

test('a saved board comes back when the investigation starts, without what no longer fits the story', async () => {
  await open({
    stageState: {
      'stranger/case': {
        version: 1,
        cards: [PROFILE, 'msgs/nobody/0/0', KNOW, BULLY],
        links: [
          { a: PROFILE, b: KNOW },
          { a: PROFILE, b: BULLY },
        ],
      },
    },
  });
  const user = userEvent.setup();
  await start(user);
  expect(cards()).toHaveLength(3);
  expect(document.querySelectorAll('#links .linked')).toHaveLength(1);
  expect(document.querySelector('#linkCount')).toHaveTextContent('1/3 קשרים');
  expect(xp()).toBe('30 XP');
  expect(document.querySelector('#reveal')).not.toBeInTheDocument();
});

test('the third link solves the case: the end, the XP saved, and play again empties the board', async () => {
  const api = await open({
    stageState: {
      'stranger/case': {
        version: 1,
        cards: [PROFILE, KNOW, BIRTHDAY, BIRTHDAY_MESSAGE, BULLY, SAD],
        links: [
          { a: PROFILE, b: KNOW },
          { a: BIRTHDAY, b: BIRTHDAY_MESSAGE },
        ],
      },
    },
  });
  const user = userEvent.setup();
  await start(user);
  expect(xp()).toBe('60 XP');
  await user.click(within(card('מיה: אני יותר חכמה')).getByRole('button', { name: 'קישור' }));
  await user.click(within(card('19.11\nאני מרגישה טיפשה')).getByRole('button', { name: 'קישור' }));
  await user.click(screen.getByRole('radio', { name: 'ההודעה הפוגענית פגעה בביטחון העצמי של נועה.' }));
  await user.click(button('בדיקת הקשר'));

  expect(screen.getByRole('heading', { level: 2, name: 'תיק החקירה פוענח!' })).toBeInTheDocument();
  expect(document.querySelector('#lead')).toHaveTextContent('מצאת 3 קשרים נכונים.');
  expect(document.querySelectorAll('#findings p')).toHaveLength(4);
  /* 3 links × 30, and 50 for solving it */
  expect(document.querySelector('#xpEnd')).toHaveTextContent('140 XP');
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/stranger/1 {"xp":140}');
  });
  expect(screen.getByRole('link', { name: /^לשלב 2/ })).toHaveAttribute('href', '/units/stranger/stages/2');
  expect(
    await screen.findByRole('dialog', { name: 'פריט חדש נפתח' }, { timeout: UNLOCK_DELAY_MS + 1000 }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'אחר כך' }));

  await user.click(button('לשחק שוב'));
  expect(button('התחלת החקירה')).toBeInTheDocument();
  expect(xp()).toBe('0 XP');
  await waitFor(() => {
    expect(savedBoards(api.changes).at(-1)).toEqual({ version: 1, cards: [], links: [] });
  });
  await start(user);
  expect(cards()).toHaveLength(0);
});

test('a board saved solved ends the stage again when the investigation starts', async () => {
  const api = await open({
    stageState: {
      'stranger/case': {
        version: 1,
        cards: [PROFILE, KNOW, BIRTHDAY, BIRTHDAY_MESSAGE, BULLY, SAD],
        links: [
          { a: PROFILE, b: KNOW },
          { a: BIRTHDAY, b: BIRTHDAY_MESSAGE },
          { a: BULLY, b: SAD },
        ],
      },
    },
  });
  const user = userEvent.setup();
  await start(user);
  expect(screen.getByRole('heading', { level: 2, name: 'תיק החקירה פוענח!' })).toBeInTheDocument();
  expect(xp()).toBe('140 XP');
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/stranger/1 {"xp":140}');
  });
});
