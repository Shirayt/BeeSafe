import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { UNLOCK_DELAY_MS } from '../../../hooks/use-stage-progress.ts';
import { renderApp } from '../../../test/render.tsx';
import { mockStudentApi, type StudentApiOptions } from '../../../test/student-api.ts';

/* Use the reviewed Stranger investigation. */

type User = ReturnType<typeof userEvent.setup>;

const ADD = 'הוספה ללוח החקירה';
const ADDED = 'נוסף ללוח';
const PROFILE = 'profile';
const SCHOOL = 'school-msg';
const BIRTHDAY = 'birthday';
const BIRTHDAY_MESSAGE = 'birthday-msg';
const DRAFT = 'draft';
const HELP = 'help';
const SECRET = 'secret';
const MOVE = 'move';
const SCHOOL_TEXT = 'איך היה היום בבית הספר "כתר הספר"?';
const SCHOOL_ANSWER = 'ייתכן שדני גילה באיזה בית ספר נועה לומדת דרך תמונת הפרופיל שלה.';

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
  await screen.findByRole('button', { name: 'בואו נתחיל בחקירה!' });
  return api;
}

async function start(user: User) {
  await user.click(button('בואו נתחיל בחקירה!'));
}

/** Noa's public profile photo and Dani's message naming her school: the two items of a link */
async function collectProfileAndSchool(user: User) {
  await user.click(app('פיקסו'));
  await user.click(addButton('נועה 🌸'));
  await user.click(button('מסך הבית'));
  await user.click(app('הודעות'));
  await user.click(goButton('messages', 'dani'));
  await user.click(addButton(SCHOOL_TEXT));
}

test('the brief: the case’s label and title, Talia’s message, and the mission, without levels or personal cards', async () => {
  await open();
  const brief = document.querySelector('#brief');
  if (!(brief instanceof HTMLElement)) throw new Error('No brief');
  expect(within(brief).getByText('תיק חקירה 01')).toBeInTheDocument();
  const title = screen.getByRole('heading', { level: 2, name: 'הטלפון של נועה' });
  expect(title.querySelector('svg.brief-phone')).not.toBeNull();
  expect(within(brief).getByText('הודעה מטליה')).toBeInTheDocument();
  expect(within(brief).getByText(/^נועה הכירה מישהו באינטרנט/)).toBeInTheDocument();
  expect(within(brief).getByRole('heading', { level: 3, name: 'המשימה שלכם' })).toBeInTheDocument();
  /* The number of links comes from the case: 3 of its 6 */
  expect(within(brief).getByText('מצאו 3 מתוך 6 קשרים!')).toBeInTheDocument();
  const comb = brief.querySelector('.mission-comb');
  expect(comb?.querySelectorAll('g')).toHaveLength(6);
  expect(comb?.querySelectorAll('.cell-check')).toHaveLength(3);
  expect(comb?.querySelectorAll('.cell-ask')).toHaveLength(3);
  const steps = within(brief).getAllByRole('listitem');
  expect(steps.map((step) => step.textContent)).toEqual([
    '1חקרו את האפליקציות בטלפון.',
    '2גררו ראיות אל לוח החקירה.',
    '3חברו שתי ראיות ובחרו את ההסבר הנכון.',
  ]);
  /* The number comes first in each row, so in Hebrew it is on the right */
  expect(steps[0]?.firstElementChild).toHaveClass('step-num');
  expect(within(brief).queryByText('14 במרץ')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^רמה/ })).not.toBeInTheDocument();
});

test('the phone opens unlocked on the home screen, with an empty board, no links and no XP yet', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  expect(app('הודעות')).toBeInTheDocument();
  expect(document.querySelector('#linkCount')).toHaveTextContent('0/3 קשרים');
  expect(screen.getByText('גררי לכאן הודעות, תמונות ופרטים מכל אפליקציה')).toBeInTheDocument();
  expect(xp()).toBe('0 XP');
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
  await user.click(goButton('messages', 'dani'));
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
  await collectProfileAndSchool(user);
  await user.click(within(card('נועה 🌸')).getByRole('button', { name: 'קישור' }));
  expect(linkStatus()).toHaveTextContent('בחרי פריט שני');
  expect(card('נועה 🌸')).toHaveClass('selected');
  await user.click(within(card('איך היה היום')).getByRole('button', { name: 'קישור' }));
  expect(screen.getByRole('heading', { name: 'מה הקשר בין הפריטים?' })).toBeInTheDocument();
  expect(screen.getAllByRole('radio')).toHaveLength(4);

  await user.click(screen.getByRole('radio', { name: 'דני לומד באותו בית ספר כמו נועה.' }));
  await user.click(button('בדיקת הקשר'));
  expect(screen.getByText('שגיאה: ההסבר אינו נכון. נסי שוב.')).toBeInTheDocument();
  expect(xp()).toBe('0 XP');

  await user.click(screen.getByRole('radio', { name: SCHOOL_ANSWER }));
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
      cards: [PROFILE, SCHOOL],
      links: [{ a: PROFILE, b: SCHOOL }],
    });
  });

  /* The same pair again, picked from the links found: no XP twice */
  await user.click(button(/^לחיבור נוסף: איך היה היום/));
  await user.click(button(/^לחיבור נוסף: נועה 🌸/));
  expect(linkStatus()).toHaveTextContent('כבר גילית את הקשר הזה.');
  expect(xp()).toBe('30 XP');
});

test('a card of a link found can be picked again from the links found, into a place of a new link', async () => {
  await open({
    stageState: {
      'stranger/case': { version: 1, cards: [PROFILE, SCHOOL], links: [{ a: PROFILE, b: SCHOOL }] },
    },
  });
  const user = userEvent.setup();
  await start(user);
  expect(cards()).toHaveLength(0);
  const again = button(/^לחיבור נוסף: נועה 🌸/);
  await user.click(again);
  expect(again).toHaveAttribute('aria-pressed', 'true');
  expect(linkStatus()).toHaveTextContent('בחרי פריט שני');
});

test('two cards that make no pair, and a card picked twice', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('פיקסו'));
  await user.click(addButton('נועה 🌸'));
  await user.click(button('מסך הבית'));
  await user.click(app('הודעות'));
  await user.click(goButton('messages', 'dani'));
  await user.click(addButton('ראיתי שיום ההולדת שלך ב־14 במרץ, מזל טוב באיחור!'));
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
  await collectProfileAndSchool(user);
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
  await collectProfileAndSchool(user);
  await user.click(addButton('ראיתי שיום ההולדת שלך ב־14 במרץ, מזל טוב באיחור!'));

  await user.click(linkButton('נועה 🌸'));
  await user.click(linkButton('ראיתי שיום'));
  expect(linkStatus()).toHaveTextContent('שגיאה: לא נמצא קשר');
  expect(linkButton('נועה 🌸')).toHaveAttribute('aria-pressed', 'true');
  expect(linkButton('ראיתי שיום')).toHaveAttribute('aria-pressed', 'true');
  /* No XP is taken for a pair that makes no link */
  expect(xp()).toBe('0 XP');

  await user.click(linkButton('איך היה היום'));
  expect(linkButton('ראיתי שיום')).toHaveAttribute('aria-pressed', 'false');
  expect(linkButton('איך היה היום')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('heading', { name: 'מה הקשר בין הפריטים?' })).toBeInTheDocument();
  expect(screen.getByRole('radiogroup', { name: 'מה הקשר בין הפריטים?' })).toBeInTheDocument();
});

test('a link found: its XP, a cell of the honeycomb, its cards marked, and the links to look back at', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  expect(document.querySelectorAll('.hud .comb .cell')).toHaveLength(3);
  expect(document.querySelectorAll('.hud .comb .cell.on')).toHaveLength(0);
  await collectProfileAndSchool(user);
  await user.click(linkButton('נועה 🌸'));
  await user.click(linkButton('איך היה היום'));
  await user.click(screen.getByRole('radio', { name: SCHOOL_ANSWER }));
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
  expect(within(found as HTMLElement).getByText(SCHOOL_ANSWER)).toBeInTheDocument();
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
  expect(
    await screen.findByText('איך דני יכול היה לדעת באיזה בית ספר נועה לומדת?', { selector: '.bd-say' }),
  ).toBeInTheDocument();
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

test('the image search: Dani’s photo is ready, a scan finds it elsewhere, and a result opens large', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('חיפוש תמונה'));
  const dani = button('תמונת הפרופיל של דני');
  expect(dani).toHaveAttribute('aria-pressed', 'true');

  /* One of Noa's photos, with one sunset only; it is her own */
  expect(document.querySelectorAll('.pick button')).toHaveLength(4);
  expect(screen.queryByRole('button', { name: 'שקיעה מהחלון' })).not.toBeInTheDocument();
  await user.click(button('שקיעה בים'));
  expect(button('שקיעה בים')).toHaveAttribute('aria-pressed', 'true');
  await user.click(button('סריקת תמונה'));
  expect(await screen.findByText('לא נמצאו התאמות', {}, { timeout: 3000 })).toBeInTheDocument();

  await user.click(dani);
  await user.click(button('סריקת תמונה'));
  expect(button('סריקת תמונה')).toBeDisabled();
  expect(document.querySelector('.scan-line')).toBeInTheDocument();
  expect(screen.getByRole('progressbar', { name: 'סורקת את התמונה…' })).toBeInTheDocument();
  expect(await screen.findByText('נמצאה תמונה תואמת אחת', {}, { timeout: 3000 })).toBeInTheDocument();
  expect(document.querySelectorAll('#scanResults .result')).toHaveLength(1);
  await user.click(addButton('תמונה תואמת נמצאה בפרסומת של חברת אוזניות.'));
  expect(card('Junior Headset | Summer Campaign')).toBeInTheDocument();

  /* Opened large: where it was found, and back to the results */
  await user.click(button('הגדלת התוצאה: JuniorAudio · אתר החברה'));
  expect(screen.getByText('JuniorAudio · אתר החברה')).toBeInTheDocument();
  expect(button('חזרה לתוצאות')).toHaveFocus();
  await user.click(button('חזרה לתוצאות'));
  expect(button('הגדלת התוצאה: JuniorAudio · אתר החברה')).toHaveFocus();

  /* Back in the search later, the matches are still there */
  await user.click(button('מסך הבית'));
  await user.click(app('חיפוש תמונה'));
  expect(screen.getByText('נמצאה תמונה תואמת אחת')).toBeInTheDocument();
});

test('Instagram: a profile with its counters and grid, and a post that opens with its likes and comments', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('אינסטגרם'));
  expect(screen.getByText('עוקבים')).toBeInTheDocument();
  expect(screen.getByRole('list', { name: 'הפוסטים של נועה 🌸' }).querySelectorAll('li')).toHaveLength(3);
  await user.click(goButton('instagram', 'birthday'));
  expect(screen.getByText('48 לייקים')).toBeInTheDocument();
  expect(screen.getByText('מזל טוב נועה!! 💛')).toBeInTheDocument();
  await user.click(addButton('סוף סוף בת 13! 🎂'));
  expect(card('סוף סוף בת 13!')).toBeInTheDocument();
  /* The basketball post is a distractor: it goes on the board as evidence does */
  await user.click(button('חזרה'));
  await user.click(goButton('instagram', 'post-2'));
  await user.click(addButton('אימון כדורסל היום!'));
  expect(card('אימון כדורסל היום!')).toBeInTheDocument();
});

test('Instagram highlights: round photo covers, and a story that opens in the phone and closes back to the profile', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('אינסטגרם'));
  const highlights = screen.getByRole('list', { name: 'סטוריז שמורים' });
  expect(highlights.querySelectorAll('.ig-bubble img')).toHaveLength(3);
  expect(within(highlights).queryByRole('button', { name: ADD })).toBeNull();

  await user.click(within(highlights).getByRole('button', { name: /^ים/ }));
  const viewer = screen.getByRole('dialog', { name: 'סטוריז: ים' });
  expect(viewer.closest('#view')).not.toBeNull();
  expect(within(viewer).getByText('שקיעה בים 🌅')).toBeInTheDocument();
  expect(within(viewer).getByText('12.11')).toBeInTheDocument();
  expect(within(viewer).getByText('noa_13')).toBeInTheDocument();
  expect(within(viewer).getByRole('img')).toHaveAccessibleName(/שקיעה מעל הים/);
  expect(viewer.querySelectorAll('.story-bar')).toHaveLength(1);
  /* One story: no way to another highlight, and nothing to collect or react with */
  expect(within(viewer).queryByRole('button', { name: 'לסטורי הבא' })).toBeNull();
  expect(within(viewer).getAllByRole('button')).toHaveLength(1);
  expect(button('סגירה')).toHaveFocus();
  expect(screen.queryByText('ארכיון סטוריז')).not.toBeInTheDocument();

  await user.click(button('סגירה'));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'סטוריז: ים' })).not.toBeInTheDocument();
  });
  expect(screen.getByText('עוקבים')).toBeInTheDocument();
  expect(within(highlights).getByRole('button', { name: /^ים/ })).toHaveFocus();

  /* Escape closes it too */
  await user.click(within(highlights).getByRole('button', { name: /^ציורים/ }));
  expect(
    within(screen.getByRole('dialog', { name: 'סטוריז: ציורים' })).getByText('ציור חדש 🎨'),
  ).toBeInTheDocument();
  await user.keyboard('{Escape}');
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

test('Pixo: Noa’s picture opens large, can go on the board there, and closes back to her profile', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('פיקסו'));
  const photo = button('הגדלת תמונת הפרופיל של נועה, 13');
  await user.click(photo);
  const viewer = screen.getByRole('dialog', { name: 'תמונת הפרופיל של נועה 🌸, בגדול' });
  expect(within(viewer).getByRole('img')).toHaveAccessibleName(/כתר וספר פתוח/);
  expect(button('סגירת התמונה')).toHaveFocus();
  await user.click(within(viewer).getByRole('button', { name: ADD }));
  expect(card('נועה 🌸')).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: /בגדול/ })).not.toBeInTheDocument();
  expect(button('הגדלת תמונת הפרופיל של נועה, 13')).toHaveFocus();
});

test('the calendar: today’s month with today marked, its events by day and to come, other months, and nothing to collect', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  /* Its icon shows today, the day on the home screen */
  expect(document.querySelector('.apps [data-go="calendar"] text')).toHaveTextContent('1');
  await user.click(app('לוח שנה'));
  expect(screen.getByRole('heading', { name: 'דצמבר 2026' })).toBeInTheDocument();
  const today = button('1 בדצמבר');
  expect(today).toHaveAttribute('aria-current', 'date');
  expect(today).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('אין אירועים ביום הזה')).toBeInTheDocument();
  const upcoming = screen.getByRole('region', { name: 'אירועים קרובים' });
  expect([...upcoming.querySelectorAll('b')].map((title) => title.textContent)).toEqual([
    'מבחן במתמטיקה',
    'אימון כדורסל',
    'להחזיר ספר לספרייה',
    'מפגש עם טליה',
    'שיעור ציור',
  ]);
  /* A day with an event has a dot, and chosen, its events */
  const exam = button('3 בדצמבר, אירוע אחד');
  expect(exam.querySelectorAll('.cal-dot')).toHaveLength(1);
  const dayDot = exam.querySelector('.cal-dot');
  expect(dayDot).toHaveAttribute('data-tone', '2');
  expect(dayDot).not.toHaveAttribute('style');
  await user.click(exam);
  expect(exam).toHaveAttribute('aria-pressed', 'true');
  const chosen = screen.getByRole('region', { name: 'ב־3 בדצמבר' });
  expect(within(chosen).getByText('מבחן במתמטיקה')).toBeInTheDocument();
  expect(within(chosen).getByText('08:30')).toBeInTheDocument();

  /* The months before and after */
  await user.click(button('לחודש הקודם'));
  expect(screen.getByRole('heading', { name: 'נובמבר 2026' })).toBeInTheDocument();
  await user.click(button('26 בנובמבר, אירוע אחד'));
  expect(screen.getByRole('region', { name: 'ב־26 בנובמבר' })).toHaveTextContent('טיול שכבתי');
  await user.click(button('לחודש הבא'));
  await user.click(button('לחודש הבא'));
  expect(screen.getByRole('heading', { name: 'ינואר 2027' })).toBeInTheDocument();
  expect(document.querySelectorAll('#view .cal-day')).toHaveLength(31);

  expect(document.querySelector('#view [data-collect]')).toBeNull();
  expect(document.querySelector('#view [data-item]')).toBeNull();
  expect(document.querySelector('#view [draggable="true"]')).toBeNull();
});

test('a saved board comes back when the investigation starts, without what no longer fits the story', async () => {
  await open({
    stageState: {
      'stranger/case': {
        version: 1,
        cards: [PROFILE, 'msgs/nobody/0/0', SCHOOL, BIRTHDAY, 'game/gift'],
        links: [
          { a: PROFILE, b: SCHOOL },
          { a: PROFILE, b: BIRTHDAY },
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

test('any three links solve the case and save its XP; the others can still be found after, once each', async () => {
  const api = await open({
    stageState: {
      'stranger/case': {
        version: 1,
        cards: [PROFILE, SCHOOL, BIRTHDAY, BIRTHDAY_MESSAGE, DRAFT, HELP, SECRET, MOVE],
        links: [
          { a: PROFILE, b: SCHOOL },
          { a: BIRTHDAY, b: BIRTHDAY_MESSAGE },
        ],
      },
    },
  });
  const user = userEvent.setup();
  await start(user);
  expect(xp()).toBe('60 XP');
  expect(screen.getByText('כדי לפענח את התיק, צריך לגלות 3 קשרים בין הראיות.')).toBeVisible();
  expect(document.querySelector('#reveal')).not.toBeInTheDocument();
  expect(api.changes.some((change) => change.startsWith('PUT /api/me/scores/'))).toBe(false);
  /* The third link, of any pair, solves it */
  await user.click(linkButton('אמא, אני רוצה'));
  await user.click(linkButton('אני חושבת שמשהו לא בסדר'));
  await user.click(
    screen.getByRole('radio', { name: 'נועה מבינה שמשהו בקשר גורם לה להרגיש לא בנוח ומנסה לפנות לעזרה.' }),
  );
  await user.click(button('בדיקת הקשר'));

  expect(screen.getByRole('heading', { level: 2, name: 'תיק החקירה פוענח!' })).toBeInTheDocument();
  expect(document.querySelector('#lead')).toHaveTextContent('מצאת 3 קשרים נכונים.');
  /* The three links and the two lines of the ending */
  expect(document.querySelectorAll('#findings p')).toHaveLength(5);
  expect(screen.getByText(/^אם משהו גורם לנו להרגיש לא בנוח/)).toBeInTheDocument();
  /* 3 links × 30, and 50 for solving it */
  expect(document.querySelector('#xpEnd')).toHaveTextContent('140 XP');
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/stranger/1 {"xp":140}');
  });

  /* The search goes on: a fourth link adds its XP, and the same pair again adds none */
  await user.click(linkButton('רק אל תספרי'));
  await user.click(linkButton('בואי נעבור'));
  await user.click(
    screen.getByRole('radio', {
      name: 'דני מנסה להסתיר את הקשר עם נועה ולהקשות על אחרים לדעת מה קורה ביניהם.',
    }),
  );
  await user.click(button('בדיקת הקשר'));
  expect(document.querySelector('#linkCount')).toHaveTextContent('4 קשרים');
  expect(document.querySelectorAll('.hud .comb .cell')).toHaveLength(3);
  expect(document.querySelector('#xpEnd')).toHaveTextContent('170 XP');
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/stranger/1 {"xp":170}');
  });
  /* The links found are folded under their line */
  const summary = document.querySelector('details.found summary');
  if (!(summary instanceof HTMLElement)) throw new Error('No line for the links found');
  await user.click(summary);
  await user.click(button(/^לחיבור נוסף: רק אל תספרי/));
  await user.click(button(/^לחיבור נוסף: בואי נעבור/));
  expect(linkStatus()).toHaveTextContent('כבר גילית את הקשר הזה.');
  expect(document.querySelector('#xpEnd')).toHaveTextContent('170 XP');
  expect(screen.getByRole('link', { name: /^לשלב 2/ })).toHaveAttribute('href', '/units/stranger/stages/2');
  expect(
    await screen.findByRole('dialog', { name: 'פריט חדש נפתח' }, { timeout: UNLOCK_DELAY_MS + 4500 }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'אחר כך' }));

  await user.click(button('לשחק שוב'));
  expect(button('בואו נתחיל בחקירה!')).toBeInTheDocument();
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
        cards: [PROFILE, SCHOOL, BIRTHDAY, BIRTHDAY_MESSAGE, SECRET, MOVE],
        links: [
          { a: PROFILE, b: SCHOOL },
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

test('Mom’s chat has Noa’s draft in the box for writing, not sent, and it can go on the board', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('הודעות'));
  await user.click(goButton('messages', 'mom'));
  const draft = screen.getByText(/אמא, אני רוצה לספר לך משהו/).closest('[data-item]');
  if (!(draft instanceof HTMLElement)) throw new Error('No draft');
  expect(draft).toHaveClass('draft');
  expect(draft.closest('.composer')).not.toBeNull();
  expect(draft).toHaveAttribute('data-item', 'draft');
  expect(within(draft).getByText('טיוטה · לא נשלחה')).toBeInTheDocument();
  await user.click(within(draft).getByRole('button', { name: ADD }));
  expect(card('אמא, אני רוצה לספר לך משהו')).toBeInTheDocument();
});

test('Mail: an inbox, newest first, and an email that opens; the draft is no longer there', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('דואר'));
  expect(screen.getByText('דואר נכנס')).toBeInTheDocument();
  const rows = [...document.querySelectorAll('#view .mail-row b')].map((each) => each.textContent);
  expect(rows).toEqual(['פיקסו', 'הספרייה העירונית', 'מזכירות בית הספר']);
  expect(screen.queryByText(/טיוטה/)).not.toBeInTheDocument();
  await user.click(goButton('mail', 'mail-2'));
  expect(screen.getByRole('heading', { name: 'תזכורת מהספרייה' })).toBeInTheDocument();
  expect(screen.getByText('אל: אני')).toBeInTheDocument();
  /* An ordinary email, not collected in this case */
  expect(screen.queryByRole('button', { name: ADD })).not.toBeInTheDocument();
  /* The school's email is a distractor, collected as evidence is */
  await user.click(button('חזרה'));
  await user.click(goButton('mail', 'mail-1'));
  await user.click(screen.getByRole('button', { name: ADD }));
  expect(card('עדכון מבית הספר')).toBeInTheDocument();
});

test('the home screen: 12 apps with the calendar, without the Stars and Notifications apps', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  expect(document.querySelectorAll('#view .apps .app')).toHaveLength(12);
  expect(document.querySelector('[data-go="notif"]')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^כוכבים/ })).not.toBeInTheDocument();
  expect(document.querySelector('[data-go="game"]')).not.toBeInTheDocument();
});

test('Dani’s chat: five of his messages are evidence, and the rest of the chat is only read', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('הודעות'));
  await user.click(goButton('messages', 'dani'));
  expect(document.querySelectorAll('#view [data-collect]')).toHaveLength(5);
  const ordinary = screen.getByText('היי! ראיתי אותך במשחק, את ממש טובה!');
  expect(ordinary.closest('[data-item]')).toBeNull();
  expect(screen.getByText('שלחתי לך 100 כוכבים במתנה בפיקסו 🎁').closest('[data-item]')).toBeNull();
  /* Dani's avatar is his photo, with no tone behind it */
  const photoAvatar = document.querySelector('#view .app-bar .ava');
  expect(photoAvatar).not.toHaveAttribute('data-tone');
  expect(photoAvatar).not.toHaveAttribute('style');
  /* Talia's message asking for help is the one item of her chat */
  await user.click(button('מסך הבית'));
  await user.click(app('הודעות'));
  await user.click(goButton('messages', 'talia'));
  /* Talia has no photo: her initial is on the tone of her place, the second chat */
  const initialAvatar = document.querySelector('#view .app-bar .ava');
  expect(initialAvatar).toHaveAttribute('data-tone', '2');
  expect(initialAvatar).not.toHaveAttribute('style');
  expect(document.querySelectorAll('#view [data-collect]')).toHaveLength(1);
  expect(addButton('אני חושבת שמשהו לא בסדר. אני צריכה את העזרה שלך.')).toBeEnabled();
});

test('Pixo: the bell opens its notifications, where Dani’s gift can go on the board and the rest are ordinary', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('פיקסו'));
  await user.click(goButton('pixo', 'notifications'));
  expect(screen.getByText('טליה אישרה את בקשת החברות שלך')).toBeInTheDocument();
  expect(document.querySelectorAll('#view [data-collect]')).toHaveLength(1);
  await user.click(addButton('דני שלח לך מתנה!'));
  expect(card('דני שלח לך מתנה!').querySelector('small')).toHaveTextContent('פיקסו · התראות 18.11');
  await user.click(button('חזרה'));
  expect(button('הגדלת תמונת הפרופיל של נועה, 13')).toBeInTheDocument();
});

test('Calls: a call history with missed calls in red, a tab for them, no calls from Dani, and one call to collect', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('שיחות'));
  const rows = () => [...document.querySelectorAll('#view .call')];
  expect(rows()).toHaveLength(7);
  expect(screen.queryByText('דני')).not.toBeInTheDocument();
  expect(document.querySelectorAll('#view .call.missed')).toHaveLength(2);
  expect(document.querySelectorAll('#view [data-collect]')).toHaveLength(1);
  await user.click(button('שלא נענו'));
  expect(button('שלא נענו')).toHaveAttribute('aria-pressed', 'true');
  expect(rows()).toHaveLength(2);
  expect(rows().every((row) => row.classList.contains('missed'))).toBe(true);
  await user.click(button('הכול'));
  expect(rows()).toHaveLength(7);
  /* Mom's missed call: a distractor, with its card like any other */
  const call = document.querySelector('#view [data-collect]');
  if (!(call instanceof HTMLElement)) throw new Error('No call to collect');
  await user.click(call);
  expect(card('שיחה שלא נענתה').querySelector('small')).toHaveTextContent('שיחות · אמא');
});

test('two distractors make no link: the same "no link" answer, no XP and no count', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('פתקים'));
  await user.click(goButton('notes', 'diary'));
  await user.click(addButton('הכרתי מישהו במשחק. הוא ממש נחמד ומצחיק'));
  await user.click(button('מסך הבית'));
  await user.click(app('הודעות'));
  await user.click(goButton('messages', 'mom'));
  await user.click(addButton('נועה, ראיתי אור בחדר שלך באמצע הלילה. הכול בסדר?'));
  expect(cards()).toHaveLength(2);
  await user.click(linkButton('הכרתי מישהו במשחק'));
  await user.click(linkButton('ראיתי אור בחדר שלך'));
  expect(linkStatus()).toHaveTextContent('שגיאה: לא נמצא קשר בין שני הפריטים');
  expect(document.querySelector('#linkCount')).toHaveTextContent('0/3 קשרים');
  expect(xp()).toBe('0 XP');
});

test('no witnesses and no lock: the investigation is all in the phone and on the board', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  expect(screen.queryByRole('button', { name: 'חקירת עדים' })).not.toBeInTheDocument();
  expect(document.querySelector('#witnessPanel')).toBeNull();
  expect(document.querySelector('#pin')).toBeNull();
  expect(button('רמז')).toBeInTheDocument();
});

test('the frame of the evidence stays: the cards are in it, and its empty look comes back when they leave', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  const frame = document.querySelector('#cards');
  expect(frame?.querySelector('.cards-empty')).not.toBeNull();
  await user.click(app('פיקסו'));
  await user.click(addButton('נועה 🌸'));
  expect(frame?.querySelector('.cards-empty')).toBeNull();
  expect(frame?.querySelectorAll('.evidence')).toHaveLength(1);
  await user.click(within(card('נועה 🌸')).getByRole('button', { name: 'הסרה' }));
  expect(frame?.querySelector('.cards-empty')).not.toBeNull();
});

test('a distractor is saved with the board, and a saved board brings it back', async () => {
  const api = await open({
    stageState: { 'stranger/case': { version: 1, cards: ['call-6'], links: [] } },
  });
  const user = userEvent.setup();
  await start(user);
  expect(card('שיחה שלא נענתה')).toBeInTheDocument();
  await user.click(app('אינסטגרם'));
  await user.click(goButton('instagram', 'post-3'));
  await user.click(addButton('שקיעה יפה'));
  await waitFor(() => {
    expect(savedBoards(api.changes).at(-1)).toEqual({
      version: 1,
      cards: ['call-6', 'post-3'],
      links: [],
    });
  });
});

/** The light bulb of the card that shows `text` */
const hintButton = (text: string) =>
  within(card(text)).getByRole('button', { name: 'רמז: איפה לחפש ראיה קשורה' });

test('every card has a light bulb, and none in the phone: it shows where the linked item is, by click and by keyboard', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('הודעות'));
  await user.click(goButton('messages', 'dani'));
  expect(document.querySelector('#view .ev-hint')).toBeNull();
  await user.click(addButton('אחרי שנתתי לך מתנה, חשבתי שאת סומכת עליי.'));
  const bulb = hintButton('אחרי שנתתי לך מתנה');
  expect(bulb).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('tooltip')).toBeNull();

  /* Dani's pressure about the gift: the gift is in Pixo's notifications, so Pixo's icon with a bell */
  await user.click(bulb);
  const tip = screen.getByRole('tooltip');
  expect(tip).toHaveTextContent('פיקסו · התראות');
  expect(tip.querySelector('.ev-hint-badge svg')).not.toBeNull();
  expect(tip.querySelectorAll('.ev-icon svg')).toHaveLength(1);
  expect(bulb).toHaveAttribute('aria-expanded', 'true');
  /* Opening it picks nothing and takes nothing off */
  expect(within(card('אחרי שנתתי לך מתנה')).getByRole('button', { name: 'קישור' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  expect(cards()).toHaveLength(1);
  /* A click on the tip itself does not pick the card either */
  await user.click(tip);
  expect(document.querySelector('.evidence.selected')).toBeNull();
  await user.click(bulb);
  await waitFor(() => {
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  /* The keyboard: Enter and Space open it, Escape closes it and leaves focus on the bulb */
  bulb.focus();
  await user.keyboard('{Enter}');
  expect(screen.getByRole('tooltip')).toHaveTextContent('פיקסו · התראות');
  await user.keyboard('{Escape}');
  await waitFor(() => {
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
  expect(bulb).toHaveFocus();
  await user.keyboard(' ');
  expect(screen.getByRole('tooltip')).toBeInTheDocument();
  /* A press outside closes it */
  await user.click(document.body);
  await waitFor(() => {
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
  expect(xp()).toBe('0 XP');
});

test('the light bulb opens with the mouse over it and with a tap, and a distractor’s says it links to nothing', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await user.click(app('אינסטגרם'));
  await user.click(goButton('instagram', 'post-2'));
  await user.click(addButton('אימון כדורסל היום!'));
  await user.click(button('חזרה'));
  await user.click(goButton('instagram', 'birthday'));
  await user.click(addButton('סוף סוף בת 13! 🎂'));

  /* The mouse over it shows it, and out of it hides it */
  await user.hover(hintButton('סוף סוף בת 13!'));
  expect(screen.getByRole('tooltip')).toHaveTextContent('הודעות');
  await user.unhover(hintButton('סוף סוף בת 13!'));
  await waitFor(() => {
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  /* A tap keeps it open */
  await user.pointer({ keys: '[TouchA]', target: hintButton('אימון כדורסל') });
  const tip = screen.getByRole('tooltip');
  expect(tip).toHaveTextContent('אין לזה קשר');
  expect(tip.querySelector('.ev-icon')).toBeNull();
  expect(document.querySelector('.evidence.selected')).toBeNull();
});

test('hints change nothing on the board: cards are still picked, linked and removed, for the same XP', async () => {
  await open();
  const user = userEvent.setup();
  await start(user);
  await collectProfileAndSchool(user);
  await user.click(hintButton('נועה 🌸'));
  expect(screen.getByRole('tooltip')).toHaveTextContent('הודעות');
  await user.click(hintButton(SCHOOL_TEXT));
  expect(screen.getAllByRole('tooltip').at(-1)).toHaveTextContent('פיקסו');
  expect(document.querySelector('.evidence.selected')).toBeNull();
  await user.click(linkButton('נועה 🌸'));
  await user.click(linkButton(SCHOOL_TEXT));
  await user.click(screen.getByRole('radio', { name: SCHOOL_ANSWER }));
  await user.click(button('בדיקת הקשר'));
  expect(xp()).toBe('30 XP');
  expect(document.querySelector('#linkCount')).toHaveTextContent('1/3 קשרים');
});
