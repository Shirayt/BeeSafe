import { parseUnit, type Unit } from '@beesafe/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import arabicUnits from '../../../../../backend/content/ar/units.json';
import hebrewUnits from '../../../../../backend/content/he/units.json';
import { renderApp } from '../../../test/render.tsx';
import { unitView } from '../../../test/fixtures.ts';
import { mockStudentApi, READY_UNITS, type StudentApiOptions } from '../../../test/student-api.ts';
import { itemId } from './case-items.ts';

/* A unit in the template plays stage 1 on this page too, in the phone of "stranger" filled with everyday life and
   with its own clues, decoys and links (case-plan.ts). Here, the ready unit "bully" as the server sends it */

function ready(units: unknown[]): Unit & { id: string } {
  const parsed = parseUnit(units.find((each) => (each as { id?: string }).id === 'bully'));
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.problems));
  return { ...parsed.unit, id: 'bully' };
}
const withBully = (units: unknown[]) => [
  ...READY_UNITS.filter(({ unit }) => unit.id !== 'bully'),
  unitView({ ...ready(units) }),
];

/* Where its items are: the group's day 1, the new chats (named by their first item), Pixo's alerts newest first */
const NICKNAME = itemId.message('class', 1, 0);
const PHOTO = itemId.pixoNotification(2);
const LAUGHS = itemId.pixoNotification(1);
const THREAT = itemId.message('chat-threat', 0, 0);
const EXCLUDED = itemId.message('chat-d0', 1, 0);
const WITHDRAWAL = itemId.noteEntry('diary', 2);

const START = 'בואו נתחיל בחקירה!';
const ADD = 'הוספה ללוח החקירה';
const button = (name: string | RegExp) => screen.getByRole('button', { name });
function app(name: string) {
  const [first] = screen.getAllByRole('button', { name: new RegExp(`^${name}`) });
  if (!first) throw new Error(`No app ${name}`);
  return first;
}
function goButton(to: string, arg: string) {
  const found = document.querySelector(`#view [data-go="${to}"][data-arg="${arg}"]`);
  if (!(found instanceof HTMLElement)) throw new Error(`No way to ${to} ${arg}`);
  return found;
}
function addButton(text: string) {
  const item = screen.getByText(text).closest('[data-item]');
  if (!(item instanceof HTMLElement)) throw new Error(`No item ${text}`);
  return within(item).getByRole('button', { name: ADD });
}
const cards = () => [...document.querySelectorAll<HTMLElement>('#cards .evidence')];
function linkButton(text: string) {
  const found = cards().find((each) => each.querySelector('p')?.textContent.includes(text));
  if (!found) throw new Error(`No card ${text}`);
  return within(found).getByRole('button', { name: 'קישור' });
}
const xp = () => document.querySelector('#xp')?.textContent;
const savedBoards = (changes: readonly string[]) =>
  changes
    .filter((change) => change.startsWith('PUT /api/me/units/bully/state/case '))
    .map((change) => (JSON.parse(change.slice(change.indexOf(' {'))) as { value: unknown }).value);

async function open(options: StudentApiOptions = {}, units: unknown[] = hebrewUnits) {
  const api = mockStudentApi({ player: { beeChosen: true }, units: withBully(units), ...options });
  renderApp('/units/bully/stages/1');
  await screen.findByRole('button', { name: START });
  return api;
}

test('the brief is the unit’s case, with the mission of the links it has', async () => {
  await open();
  const brief = document.querySelector('#brief');
  if (!(brief instanceof HTMLElement)) throw new Error('No brief');
  expect(screen.getByRole('heading', { level: 2, name: 'מה קרה לעומר?' })).toBeInTheDocument();
  expect(within(brief).getByText('תיק חקירה')).toBeInTheDocument();
  expect(within(brief).getByText('הודעה מ־QueenB')).toBeInTheDocument();
  expect(within(brief).getByText(/^עומר הפסיק לכתוב בקבוצת הכיתה/)).toBeInTheDocument();
  expect(within(brief).getByText('מצאו 3 מתוך 4 קשרים!')).toBeInTheDocument();
  /* Nothing saved yet: no offer to start over */
  expect(document.querySelector('#resume')).toBeNull();
});

test('Messages holds the private chats and the group; Back goes to the list, Home to the home screen', async () => {
  await open();
  const user = userEvent.setup();
  await user.click(button(START));
  expect(screen.getAllByRole('button', { name: /^[א-ת]/ }).length).toBeGreaterThanOrEqual(12);
  await user.click(app('הודעות'));
  const view = document.querySelector('#view');
  if (!(view instanceof HTMLElement)) throw new Error('No screen');
  for (const name of ['רון', 'יואב', "ח'2, הכיתה", 'אמא', 'סבתא'])
    expect(within(view).getAllByText(name).length).toBeGreaterThan(0);
  await user.click(goButton('msgs', 'class'));
  expect(screen.getByText('יואב: שוב הלוזר הגיע 😂 כבר פעם שלישית השבוע')).toBeInTheDocument();
  /* An everyday message is life, not evidence: nothing to add */
  const everyday = screen.getByText('מיה: מישהו יודע מה צריך להביא מחר לשיעור אמנות?').closest('[data-item]');
  expect(everyday).toBeNull();
  await user.click(button('חזרה'));
  expect(goButton('msgs', 'class')).toBeInTheDocument();
  await user.click(button('מסך הבית'));
  expect(app('הודעות')).toBeInTheDocument();
});

test('collecting harmful items alone solves nothing; a decoy goes on the board and links to nothing', async () => {
  const api = await open();
  const user = userEvent.setup();
  await user.click(button(START));
  await user.click(app('הודעות'));
  await user.click(goButton('msgs', 'class'));
  await user.click(addButton('יואב: שוב הלוזר הגיע 😂 כבר פעם שלישית השבוע'));
  await user.click(button('חזרה'));
  await user.click(goButton('msgs', 'chat-threat'));
  await user.click(addButton('אם תספר למורה זה רק יהיה יותר גרוע'));
  await user.click(button('חזרה'));
  await user.click(goButton('msgs', 'chat-d0'));
  await user.click(addButton('ראית? פתחו קבוצה חדשה, "ח\'2 בלי עומר". כמעט כל הכיתה שם'));
  await user.click(addButton('חחח הזריקה שלך באימון הייתה מזעזעת 😂 נשחק שוב בשבת?'));
  expect(cards()).toHaveLength(4);
  expect(document.querySelector('#linkCount')).toHaveTextContent('0/3 קשרים');
  expect(document.querySelector('#reveal')).toBeNull();
  expect(xp()).toBe('0 XP');
  /* The decoy and a clue make no link */
  await user.click(linkButton('חחח הזריקה'));
  await user.click(linkButton('ראית? פתחו'));
  expect(screen.queryByRole('radio')).toBeNull();
  expect(xp()).toBe('0 XP');
  await waitFor(() => {
    expect(savedBoards(api.changes).at(-1)).toMatchObject({
      cards: [NICKNAME, THREAT, EXCLUDED, itemId.message('chat-d0', 0, 0)],
    });
  });
  expect(api.changes.some((change) => change.startsWith('PUT /api/me/scores/'))).toBe(false);
});

test('exactly three explained links solve the case; playing again asks first', async () => {
  const api = await open({
    stageState: {
      'bully/case': {
        version: 1,
        cards: [NICKNAME, PHOTO, LAUGHS, THREAT],
        links: [
          { a: NICKNAME, b: PHOTO },
          { a: PHOTO, b: LAUGHS },
        ],
      },
    },
  });
  const user = userEvent.setup();
  /* A board from an earlier visit: the brief says so, and offers to start over */
  expect(document.querySelector('#resume')).toHaveTextContent('נמצאו 2 קשרים');
  await user.click(button(START));
  expect(xp()).toBe('60 XP');
  expect(document.querySelector('#reveal')).toBeNull();
  await user.click(button(/^לחיבור נוסף: יואב: שוב הלוזר/));
  await user.click(linkButton('אם תספר למורה'));
  await user.click(
    screen.getByRole('radio', {
      name: 'מי שקורא לעומר בכינוי בקבוצה הוא גם מי שמאיים עליו בפרטי, כדי שלא יספר למורה.',
    }),
  );
  await user.click(button('בדיקת הקשר'));
  expect(screen.getByRole('heading', { level: 2, name: 'תיק החקירה פוענח!' })).toBeInTheDocument();
  expect(document.querySelector('#xpEnd')).toHaveTextContent('140 XP');
  /* The unit's lesson closes it */
  expect(screen.getByText(/^הכינויים, התמונה וההדרה עוזרים להבין/)).toBeInTheDocument();
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/bully/1 {"xp":140}');
  });

  await user.click(button('לשחק שוב'));
  const dialog = screen.getByRole('dialog', { name: 'להתחיל את החקירה מחדש?' });
  await user.click(within(dialog).getByRole('button', { name: 'ביטול' }));
  expect(screen.queryByRole('dialog', { name: 'להתחיל את החקירה מחדש?' })).toBeNull();
  expect(screen.getByRole('heading', { level: 2, name: 'תיק החקירה פוענח!' })).toBeInTheDocument();
  await user.click(button('לשחק שוב'));
  await user.click(button('כן, להתחיל מחדש'));
  expect(button(START)).toBeInTheDocument();
  expect(xp()).toBe('0 XP');
  await waitFor(() => {
    expect(savedBoards(api.changes).at(-1)).toEqual({ version: 1, cards: [], links: [] });
  });
});

test('a saved board can be started over from the brief, after confirming', async () => {
  const api = await open({
    stageState: { 'bully/case': { version: 1, cards: [EXCLUDED, WITHDRAWAL], links: [] } },
  });
  const user = userEvent.setup();
  expect(document.querySelector('#resume')).toHaveTextContent('החקירה שמורה מהביקור הקודם');
  await user.click(button('התחלה מחדש'));
  await user.click(button('כן, להתחיל מחדש'));
  await waitFor(() => {
    expect(savedBoards(api.changes).at(-1)).toEqual({ version: 1, cards: [], links: [] });
  });
  await user.click(button(START));
  expect(cards()).toHaveLength(0);
});

test('a unit written in Arabic is played in Arabic: its case and the everyday phone', async () => {
  await open({}, arabicUnits);
  expect(screen.getByRole('heading', { level: 2, name: 'ماذا حدث لمازن؟' })).toBeInTheDocument();
  expect(screen.getByText('رسالة من QueenB').closest('[lang]')).toHaveAttribute('lang', 'ar');
  const user = userEvent.setup();
  await user.click(button(START));
  await user.click(app('الرسائل'));
  expect(screen.getAllByText('ثامن 2، الصف').length).toBeGreaterThan(0);
});
