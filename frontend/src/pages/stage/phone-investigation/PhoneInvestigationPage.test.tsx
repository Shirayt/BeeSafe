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
const SECRET = itemId.message('dani', 6, 0);
const MOVE = itemId.message('dani', 7, 0);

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
  /* Its two cards leave the cards being worked on; the board keeps them, in the link */
  expect(cards()).toHaveLength(0);
  await waitFor(() => {
    expect(savedBoards(api.changes).at(-1)).toEqual({
      version: 1,
      cards: [PROFILE, KNOW],
      links: [{ a: PROFILE, b: KNOW }],
    });
  });

  /* The same pair again, picked from the links found: no XP twice */
  await user.click(button(/^לחיבור נוסף: 20\.11 דני הזכיר/));
  await user.click(button(/^לחיבור נוסף: נועה 🌸/));
  expect(linkStatus()).toHaveTextContent('כבר גילית את הקשר הזה.');
  expect(xp()).toBe('30 XP');
});

test('a card of a link found can be picked again from the links found, for another link it is part of', async () => {
  await open({
    stageState: {
      'stranger/case': { version: 1, cards: [BULLY, SAD], links: [{ a: BULLY, b: SAD }] },
    },
  });
  const user = userEvent.setup();
  await start(user);
  expect(cards()).toHaveLength(0);
  /* "18.11: you sound older than anyone I know" makes a link with the sad diary entry too */
  await user.click(app('הודעות'));
  await user.click(goButton('msgs', 'dani'));
  await user.click(addButton('את נשמעת הרבה יותר בוגרת מכל מי שאני מכיר. אף אחד לא מבין אותך כמוני'));
  await user.click(linkButton('את נשמעת'));
  const again = button(/^לחיבור נוסף: 19\.11/);
  await user.click(again);
  expect(again).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('heading', { name: 'מה הקשר בין הפריטים?' })).toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: /^המחמאה עשויה לחזק/ }));
  await user.click(button('בדיקת הקשר'));
  expect(xp()).toBe('60 XP');
  expect(document.querySelectorAll('#links .linked')).toHaveLength(2);
  expect(cards()).toHaveLength(0);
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

/** The "link" button of the card that shows `text`, which picks it for one of the two places */
const linkButton = (text: string) => within(card(text)).getByRole('button', { name: 'קישור' });
/** The card in a place of the link being made, by its place */
const inPlace = (place: 'ראשונה' | 'שנייה') =>
  screen.queryByRole('button', { name: `הוצאת ראיה ${place} מהחיבור` });

test('the two places of a link: a card picked takes a place, and its × takes it out again', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await collectProfileAndDiary(user);
  expect(inPlace('ראשונה')).not.toBeInTheDocument();
  expect(screen.getByText('ראיה ראשונה')).toBeInTheDocument();

  await user.click(linkButton('נועה 🌸'));
  expect(linkButton('נועה 🌸')).toHaveAttribute('aria-pressed', 'true');
  expect(inPlace('ראשונה')).toBeInTheDocument();
  expect(inPlace('שנייה')).not.toBeInTheDocument();

  const out = inPlace('ראשונה');
  if (!out) throw new Error('No card in the first place');
  await user.click(out);
  expect(inPlace('ראשונה')).not.toBeInTheDocument();
  expect(linkButton('נועה 🌸')).toHaveAttribute('aria-pressed', 'false');
  expect(linkStatus()).toHaveTextContent('הבחירה בוטלה');
});

test('two cards that make no link stay in their places, and a third card takes the second place', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await collectProfileAndDiary(user);
  await user.click(button('מסך הבית'));
  await user.click(app('פיקסו'));
  await user.click(goButton('pixo', 'dani'));
  await user.click(addButton('מחפש חברים לשחק איתם ערב־ערב'));

  await user.click(linkButton('נועה 🌸'));
  await user.click(linkButton('מחפש חברים'));
  expect(linkStatus()).toHaveTextContent('שגיאה: לא נמצא קשר');
  expect(linkButton('נועה 🌸')).toHaveAttribute('aria-pressed', 'true');
  expect(linkButton('מחפש חברים')).toHaveAttribute('aria-pressed', 'true');
  /* No XP is taken for a pair that makes no link */
  expect(xp()).toBe('0 XP');

  await user.click(linkButton('דני הזכיר'));
  expect(linkButton('מחפש חברים')).toHaveAttribute('aria-pressed', 'false');
  expect(linkButton('דני הזכיר')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('heading', { name: 'מה הקשר בין הפריטים?' })).toBeInTheDocument();
  expect(screen.getByRole('radiogroup', { name: 'מה הקשר בין הפריטים?' })).toBeInTheDocument();
});

test('a link found: its XP, a cell of the honeycomb, its cards marked, and the links to look back at', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  expect(document.querySelectorAll('.hud .comb .cell')).toHaveLength(3);
  expect(document.querySelectorAll('.hud .comb .cell.on')).toHaveLength(0);
  await collectProfileAndDiary(user);
  await user.click(linkButton('נועה 🌸'));
  await user.click(linkButton('דני הזכיר'));
  await user.click(screen.getByRole('radio', { name: /^סמל בית הספר בתמונה/ }));
  await user.click(button('בדיקת הקשר'));

  expect(document.querySelector('.ws-success')).toHaveTextContent('+30 XP');
  expect(document.querySelectorAll('.hud .comb .cell.on')).toHaveLength(1);
  /* The places are empty for the next link, and the two cards have left the cards being worked on */
  expect(inPlace('ראשונה')).not.toBeInTheDocument();
  expect(cards()).toHaveLength(0);
  expect(document.querySelector('.collected .count-chip')).toHaveTextContent('0');

  /* The links found are folded under their line, which says how many */
  const found = document.querySelector('details.found');
  expect(found).not.toHaveAttribute('open');
  const summary = found?.querySelector('summary');
  if (!(summary instanceof HTMLElement)) throw new Error('No line for the links found');
  expect(summary).toHaveTextContent('קשרים1');
  await user.click(summary);
  expect(found).toHaveAttribute('open');
  expect(within(found as HTMLElement).getByText(/^סמל בית הספר בתמונה/)).toBeInTheDocument();
  expect(
    within(found as HTMLElement).getByRole('button', { name: /^לחיבור נוסף: נועה 🌸/ }),
  ).toBeInTheDocument();
});

test('QueenB’s hint asks about a pair with one item on the board, in her bubble', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await screen.findByRole('button', { name: 'לדבר עם QueenB' });
  await user.click(button('רמז'));
  expect(
    await screen.findByText('נסי לחבר שני פריטים ולחשוב מה הם מלמדים יחד.', { selector: '.bd-say' }),
  ).toBeInTheDocument();
  await user.click(app('פיקסו'));
  await user.click(addButton('נועה 🌸'));
  await user.click(button('רמז'));
  expect(await screen.findByText('מה אפשר ללמוד מתמונה תמימה?', { selector: '.bd-say' })).toBeInTheDocument();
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

test('the image search: Dani’s photo is ready, a scan finds it elsewhere, and a result opens large', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('חיפוש תמונה'));
  const dani = button('תמונת הפרופיל של דני');
  expect(dani).toHaveAttribute('aria-pressed', 'true');

  /* One of Noa's photos: two are the same drawing, and only the one chosen is pressed; it is her own */
  await user.click(button('שקיעה בים'));
  expect(button('שקיעה בים')).toHaveAttribute('aria-pressed', 'true');
  expect(button('עננים בשמיים')).toHaveAttribute('aria-pressed', 'false');
  await user.click(button('סריקת תמונה'));
  expect(await screen.findByText('לא נמצאו התאמות', {}, { timeout: 3000 })).toBeInTheDocument();

  await user.click(dani);
  await user.click(button('סריקת תמונה'));
  expect(button('סריקת תמונה')).toBeDisabled();
  expect(document.querySelector('.scan-line')).toBeInTheDocument();
  expect(screen.getByRole('progressbar', { name: 'סורקת את התמונה…' })).toBeInTheDocument();
  expect(await screen.findByText('נמצאו 14 התאמות', {}, { timeout: 3000 })).toBeInTheDocument();
  expect(document.querySelectorAll('#scanResults .result')).toHaveLength(2);
  await user.click(addButton('"Junior Headset | Summer Campaign", פרסומת של חברת אוזניות'));
  expect(card('תוצאה דומה')).toBeInTheDocument();

  /* Opened large: where it was found, and back to the results */
  await user.click(button('הגדלת התוצאה: JuniorAudio · אתר החברה'));
  expect(screen.getByText('JuniorAudio · אתר החברה')).toBeInTheDocument();
  expect(button('חזרה לתוצאות')).toHaveFocus();
  await user.click(button('חזרה לתוצאות'));
  expect(button('הגדלת התוצאה: JuniorAudio · אתר החברה')).toHaveFocus();

  /* Back in the search later, the matches are still there */
  await user.click(button('מסך הבית'));
  await user.click(app('חיפוש תמונה'));
  expect(screen.getByText('נמצאו 14 התאמות')).toBeInTheDocument();
});

test('Instagram: a profile with its counters and grid, and a post that opens with its likes and comments', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('אינסטגרם'));
  expect(screen.getByText('עוקבים')).toBeInTheDocument();
  expect(screen.getByRole('list', { name: 'הפוסטים של נועה 🌸' }).querySelectorAll('li')).toHaveLength(3);
  await user.click(goButton('instagram', '0'));
  expect(screen.getByText('48 לייקים')).toBeInTheDocument();
  expect(screen.getByText('מזל טוב נועה!! 💛')).toBeInTheDocument();
  await user.click(addButton('סוף סוף בת 13! 🎂'));
  expect(card('סוף סוף בת 13!')).toBeInTheDocument();
  /* A highlight opens the story archive */
  await user.click(button('חזרה'));
  await user.click(button(/^ים/));
  expect(screen.getByText('🌅 שקיעה בים · 12.11')).toBeInTheDocument();
});

test('Pixo: Noa’s picture opens large, can go on the board there, and closes back to her profile', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('פיקסו'));
  const photo = button('הגדלת תמונת הפרופיל של נועה, 13');
  await user.click(photo);
  const viewer = screen.getByRole('dialog', { name: 'תמונת הפרופיל של נועה 🌸, בגדול' });
  expect(within(viewer).getByRole('img')).toHaveAccessibleName(/סמל של כתר וספר פתוח/);
  expect(button('סגירת התמונה')).toHaveFocus();
  await user.click(within(viewer).getByRole('button', { name: ADD }));
  expect(card('נועה 🌸')).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: /בגדול/ })).not.toBeInTheDocument();
  expect(button('הגדלת תמונת הפרופיל של נועה, 13')).toHaveFocus();
});

test('the phone has no calendar app', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  expect(screen.queryByRole('button', { name: /^יומן/ })).not.toBeInTheDocument();
  expect(document.querySelector('[data-go="calendar"]')).not.toBeInTheDocument();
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
  /* The two cards of the link kept are in it, not among the cards being worked on */
  expect(cards()).toHaveLength(1);
  expect(document.querySelectorAll('#links .linked')).toHaveLength(1);
  expect(document.querySelector('#linkCount')).toHaveTextContent('1/3 קשרים');
  expect(xp()).toBe('30 XP');
  expect(document.querySelector('#reveal')).not.toBeInTheDocument();
});

test('three supporting links need a warning sign before the case ends and saves XP', async () => {
  const api = await open({
    stageState: {
      'stranger/case': {
        version: 1,
        cards: [PROFILE, KNOW, BIRTHDAY, BIRTHDAY_MESSAGE, BULLY, SAD, SECRET, MOVE],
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
  expect(xp()).toBe('90 XP');
  expect(screen.getByText('נשאר למצוא קשר שמראה לחץ או ניסיון להסתיר את השיחות.')).toBeVisible();
  expect(document.querySelector('#reveal')).not.toBeInTheDocument();
  expect(api.changes.some((change) => change.startsWith('PUT /api/me/scores/'))).toBe(false);
  await user.click(linkButton('רק אל תספרי'));
  await user.click(linkButton('בואי נעבור'));
  await user.click(screen.getByRole('radio', { name: 'שתי ההודעות מצביעות על ניסיון להסתיר את התקשורת.' }));
  await user.click(button('בדיקת הקשר'));

  expect(screen.getByRole('heading', { level: 2, name: 'תיק החקירה פוענח!' })).toBeInTheDocument();
  expect(document.querySelector('#lead')).toHaveTextContent('מצאת 4 קשרים נכונים.');
  expect(document.querySelectorAll('#findings p')).toHaveLength(5);
  /* 4 links × 30, and 50 for solving it */
  expect(document.querySelector('#xpEnd')).toHaveTextContent('170 XP');
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/stranger/1 {"xp":170}');
  });
  expect(screen.getByRole('link', { name: /^לשלב 2/ })).toHaveAttribute('href', '/units/stranger/stages/2');
  expect(
    await screen.findByRole('dialog', { name: 'פריט חדש נפתח' }, { timeout: UNLOCK_DELAY_MS + 4500 }),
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
        cards: [PROFILE, KNOW, BIRTHDAY, BIRTHDAY_MESSAGE, SECRET, MOVE],
        links: [
          { a: PROFILE, b: KNOW },
          { a: BIRTHDAY, b: BIRTHDAY_MESSAGE },
          { a: SECRET, b: MOVE },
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
