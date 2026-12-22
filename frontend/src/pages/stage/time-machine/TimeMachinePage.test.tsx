import { timeMachineOf } from '../../../test/time-machines.ts';
import { timeMachine } from '../../../content/he/time-machine.ts';
import { buildTimeMachinePlan } from './levels.ts';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { renderApp } from '../../../test/render.tsx';
import { mockStudentApi } from '../../../test/student-api.ts';
import type { ScreenView } from './scene/view.ts';
import { signsOf } from './time-machine.ts';

/* The screen is drawn in PixiJS, and jsdom has no canvas: a list of what the screen shows takes its place, so the
   game's messages, their states and the stamp can be read */
vi.mock('./scene/Screen.tsx', () => ({
  Screen: ({ view }: { view: ScreenView }) => (
    <div role="img" aria-label="המסך" data-mode={view.mode} data-rewinding={String(view.rewinding)}>
      <p data-testid="clock">{view.clock}</p>
      <ol>
        {view.feed.map((item) => (
          <li key={item.id} data-state={item.state} data-mine={String(item.mine === true)}>
            {item.msg.t}
          </li>
        ))}
      </ol>
      {view.stamp && <p data-testid="stamp">{view.stamp.text}</p>}
      {view.dayCard && <p data-testid="day-card">{view.dayCard.day}</p>}
    </div>
  ),
}));

/* The Stranger unit has 13 signs. The Bully fixture has 3. The tests run the clock with fake timers. */

const FIRST_SIGN = 'כמה את בת? ומאיזו עיר?';
const FIRST_NORMAL = 'היי! ראיתי אותך בשרת';
const FIRST_TRICKY = 'את משחקת ממש טוב';
/* The texts of the 13 signs of the content, to know which message to stop on */
const SIGN_TEXTS = new Set(
  signsOf(buildTimeMachinePlan(timeMachineOf('stranger', 'he'), timeMachine).levels).map((sign) => sign.t),
);
const TICK_MS = 100;
const GIVE_UP_AFTER_MS = 400_000;

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(window, 'SpeechRecognition');
});

/** Lets the game run for `ms`, with its timers */
const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/** The page loaded, then the timers fake: the page's own loading needs real ones */
async function open(unitId = 'stranger') {
  const app = renderApp(`/units/${unitId}/stages/3`);
  await screen.findByRole('button', { name: 'להדליק את המכונה' });
  /* userEvent waits on a real timer, which fake timers never fire: the clicks are Testing Library's own */
  vi.useFakeTimers();
  return app;
}

const stop = () => {
  fireEvent.click(screen.getByRole('button', { name: '✋ עצור!' }));
};

const click = async (name: string | RegExp) => {
  fireEvent.click(screen.getByRole('button', { name }));
  await tick(0);
};

/** From the brief to the first message: the machine on, "I will help", the three steps of the tour */
async function toTheGame() {
  await click('להדליק את המכונה');
  await click('כן, אני אעזור ▸');
  await click('הבא ▸');
  await click('הבא ▸');
  await click('הבנתי, מתחילים ▸');
  await tick(0);
}

const live = () => document.querySelector('li[data-state="live"]')?.textContent ?? null;
const lamps = () => document.querySelector('#lamps')?.textContent;
const guide = () => document.querySelector('.guide p')?.textContent;

/** Runs the game until `text` is the message on the screen */
async function untilLive(text: string) {
  for (let waited = 0; live() !== text; waited += TICK_MS) {
    if (waited > GIVE_UP_AFTER_MS) throw new Error(`"${text}" never came on the screen`);
    await tick(TICK_MS);
  }
}

/** Plays the three screens, stopping on every sign in `signs` (all of them with no list); stops at the end of them */
async function playWeek(signs?: readonly string[]) {
  const stopped = new Set<string>();
  for (let waited = 0; !screen.queryByRole('button', { name: 'הבנתי, לגלגל ▸' }); waited += TICK_MS) {
    if (waited > GIVE_UP_AFTER_MS) throw new Error('The week did not end');
    const now = live();
    if (now !== null && !stopped.has(now) && (signs ? signs.includes(now) : SIGN_TEXTS.has(now))) {
      stopped.add(now);
      stop();
    }
    await tick(TICK_MS);
  }
}

/** Turns the dial of time back, a day at a time, until it reaches the past and the signs are sent */
async function turnToThePast() {
  while (screen.queryByRole('button', { name: '◀◀ אחורה' })) {
    await click('◀◀ אחורה');
    await tick(700);
  }
}

/** From "why send them back" to the end, with the thanks read */
async function sendToThePast() {
  await click('הבנתי, לגלגל ▸');
  await turnToThePast();
  for (let waited = 0; !screen.queryByRole('button', { name: 'לסיכום ▸' }); waited += TICK_MS) {
    if (waited > GIVE_UP_AFTER_MS) throw new Error('The replay did not end');
    await tick(TICK_MS);
  }
  await click('לסיכום ▸');
}

test('the brief, QueenB asking for help, and the tour of three steps lead to the first message', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  expect(screen.getByRole('heading', { level: 2, name: 'לעצור בזמן' })).toBeInTheDocument();
  await click('להדליק את המכונה');
  expect(guide()).toContain('תעזרי לי לתפוס אותם?');
  await click('כן, אני אעזור ▸');
  expect(screen.getByRole('heading', { level: 3, name: '1 · צופים' })).toBeInTheDocument();
  await click('הבא ▸');
  expect(screen.getByRole('heading', { level: 3, name: '2 · עוצרים' })).toBeInTheDocument();
  await click('הבא ▸');
  expect(screen.getByRole('heading', { level: 3, name: '3 · שולחים לעבר' })).toBeInTheDocument();
  await click('הבנתי, מתחילים ▸');
  expect(screen.getByRole('button', { name: '✋ עצור!' })).toBeInTheDocument();
  await untilLive(FIRST_NORMAL);
  expect(screen.getByTestId('clock')).toHaveTextContent('יום ראשון');
  expect(lamps()).toBe('0/13');
});

test('stopping on a sign catches it: the stamp, QueenB’s praise, the count and the XP', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await untilLive(FIRST_SIGN);
  stop();
  await tick(0);
  expect(screen.getByTestId('stamp')).toHaveTextContent('נתפס');
  expect(guide()).toBe('נכון! גיל ועיר הם פרטים אישיים. לא משתפים אותם עם מי שלא מכירים.');
  expect(document.querySelector('li[data-state="caught"]')).toHaveTextContent(FIRST_SIGN);
  expect(lamps()).toBe('1/13');
  expect(screen.getByRole('banner')).toHaveTextContent('15');
  /* The time stands while the sign is explained, and goes on after */
  await tick(1500);
  expect(live()).toBeNull();
  await tick(1000);
  expect(live()).not.toBe(FIRST_SIGN);
});

test('the same sign cannot be caught twice', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await untilLive(FIRST_SIGN);
  stop();
  await tick(2100);
  stop();
  await tick(0);
  expect(lamps()).toBe('1/13');
});

test('a stop on an ordinary message says to wait for a sign; on one that only sounds suspicious it says why', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await untilLive(FIRST_NORMAL);
  stop();
  await tick(0);
  expect(guide()).toBe('זו הודעה רגילה. חכי לסימן אזהרה.');
  expect(lamps()).toBe('0/13');
  expect(screen.getByRole('banner')).not.toHaveTextContent('15');

  await untilLive(FIRST_TRICKY);
  stop();
  await tick(0);
  expect(guide()).toBe('מחמאה על המשחק זה עוד בסדר. שימי לב מה מבקשים אחריה.');
});

test('the space key stops the time too', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await untilLive(FIRST_SIGN);
  fireEvent.keyDown(document.body, { code: 'Space' });
  await tick(0);
  expect(lamps()).toBe('1/13');
});

test('a sign that just left the screen is still caught by a stop right after it', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await untilLive(FIRST_SIGN);
  /* The next message comes after 2500 ms: a stop 100 ms after it is a stop on the sign that just went */
  while (live() === FIRST_SIGN) await tick(50);
  stop();
  await tick(0);
  expect(lamps()).toBe('1/13');
});

test('the signs that were missed come back slowly at the end of the screen', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await untilLive(FIRST_SIGN);
  /* No stop: the first screen has three signs, and they are shown again, slowly */
  for (let waited = 0; !guide()?.startsWith('פספסנו'); waited += TICK_MS) {
    if (waited > GIVE_UP_AFTER_MS) throw new Error('Nothing came back');
    await tick(TICK_MS);
  }
  expect(guide()).toBe('פספסנו 3 סימנים. נריץ אותם שוב, לאט.');
  await untilLive(FIRST_SIGN);
  /* It stays 4 seconds, and then says what the sign was */
  await tick(4300);
  expect(guide()).toContain('זה היה הסימן: בקשת פרטים אישיים.');
  expect(lamps()).toBe('0/13');
});

test('a whole game: every sign stopped, sent to the past, and the end with 3 stars and the XP saved', async () => {
  const api = mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await playWeek();
  expect(guide()).toBe('תפסת את כולם! עכשיו שלחי אותם אליי לעבר.');

  await click('הבנתי, לגלגל ▸');
  expect(guide()).toBe('כל סימני האזהרה מוכנים. סובבי את גלגל הזמן אחורה ◀◀');
  await turnToThePast();
  /* The replay: each sign, and QueenB's own answer to it, on its own side */
  await tick(8000);
  expect(document.querySelector('li[data-mine="true"]')).toBeInTheDocument();
  await tick(30_000);
  expect(guide()).toContain('בחיים האמיתיים אין מכונת זמן');
  await click('לסיכום ▸');

  const end = document.querySelector<HTMLElement>('#end');
  if (!end) throw new Error('No end');
  expect(within(end).getByRole('heading', { level: 2 })).toHaveTextContent('עין של בלשית!');
  expect(within(end).getByRole('img', { name: '3 כוכבים מתוך 3' })).toBeInTheDocument();
  expect(end.querySelector('#days')).toHaveTextContent('יום ראשון: תפסת 3 מתוך 3');
  expect(end.querySelector('.key')).toHaveTextContent('כשרואים אחד, עוצרים ומספרים');
  expect(end.querySelector('#xpEnd')).toHaveTextContent('225 XP');
  expect(within(end).getByRole('link', { name: /שלב 4/ })).toHaveAttribute(
    'href',
    '/units/stranger/stages/4',
  );
  vi.useRealTimers();
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/stranger/3 {"xp":225}');
  });
});

test('a game with no sign caught still ends, with one star and what to learn', async () => {
  const api = mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await playWeek([]);
  expect(guide()).toBe('תפסת 0 מתוך 13. בצג מסומנים כל הסימנים. שלחי אותם אליי לעבר, ואלמד לזהות אותם.');
  await sendToThePast();
  expect(screen.getByRole('heading', { level: 2, name: 'התחלה טובה' })).toBeInTheDocument();
  expect(document.querySelector('#xpEnd')).toHaveTextContent('10 XP');
  vi.useRealTimers();
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/stranger/3 {"xp":10}');
  });
});

test('stops on ordinary messages are counted, kindly, at the end', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await untilLive(FIRST_NORMAL);
  stop();
  await playWeek();
  await sendToThePast();
  expect(document.querySelector('#days')).toHaveTextContent('עצרת פעם אחת על הודעה רגילה');
});

test('play again: back to the start with no XP, and the game can be played once more', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await playWeek([]);
  await sendToThePast();
  await click('לשחק שוב');
  expect(guide()).toContain('תעזרי לי לתפוס אותם?');
  expect(screen.getByRole('banner')).not.toHaveTextContent('XP 10');
  await click('כן, אני אעזור ▸');
  expect(screen.getByRole('heading', { level: 3, name: '1 · צופים' })).toBeInTheDocument();
});

test('a unit in the template plays its own signs, its own story and its own lesson', async () => {
  const api = mockStudentApi({ player: { beeChosen: true } });
  await open('bully');
  await click('להדליק את המכונה');
  expect(guide()).toBe('עזרי לי עם בריונים');
  await click('כן, אני אעזור ▸');
  await click('הבא ▸');
  await click('הבא ▸');
  await click('הבנתי, מתחילים ▸');
  await untilLive('שלחי תמונה שלך');
  expect(lamps()).toBe('0/3');
  await playWeek(['שלחי תמונה שלך', 'מי רוצה להיפגש?', 'קישור למתנה']);
  expect(guide()).toBe('תפסת את כולם! עכשיו שלחי אותם אליי לעבר.');
  await sendToThePast();
  expect(document.querySelector('.key')).toHaveTextContent('שיעור על סימני אזהרה');
  expect(document.querySelector('#xpEnd')).toHaveTextContent('75 XP');
  vi.useRealTimers();
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/bully/3 {"xp":75}');
  });
});

test('the delivery case plays through all three screens and saves its score', async () => {
  const api = mockStudentApi({ player: { beeChosen: true } });
  const stage = timeMachineOf('missing-package', 'he');
  await open('missing-package');
  await toTheGame();
  await playWeek(stage.warnings.map((w) => w.text));
  await sendToThePast();
  expect(document.querySelector('.key')).toHaveTextContent(stage.lesson ?? 'missing lesson');
  vi.useRealTimers();
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/missing-package/3 {"xp":75}');
  });
});

test('without speech recognition in the browser, the brief says the voice is not there', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  const box = screen.getByRole('checkbox');
  expect(box).toBeDisabled();
  expect(screen.getByText('הדפדפן הזה לא תומך במשחק עם הקול')).toBeInTheDocument();
});

test('with the voice: the player says "עצור" and the sign on the screen is caught', async () => {
  class Listener {
    static last: Listener | null = null;
    lang = '';
    continuous = false;
    interimResults = false;
    onresult: ((event: { resultIndex: number; results: [[{ transcript: string }]] }) => void) | null = null;
    onerror = null;
    onend = null;
    onstart: (() => void) | null = null;
    constructor() {
      Listener.last = this;
    }
    start() {
      this.onstart?.();
    }
    stop() {
      /* nothing is listening any more */
    }
  }
  Object.assign(window, { SpeechRecognition: Listener });
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  const box = screen.getByRole('checkbox');
  expect(box).toBeEnabled();
  fireEvent.click(box);
  expect(screen.getByText(/ייתכן שהוא ישלח את הקול לשירות חיצוני/)).toBeInTheDocument();
  await click('להדליק את המכונה');
  await click('כן, אני אעזור ▸');
  await click('הבא ▸');
  await click('הבא ▸');
  await click('הבנתי, מתחילים ▸');
  await tick(2000);
  expect(guide()).toBe('צעקי "עצור!" או לחצי על ✋ בזמן');
  expect(Listener.last?.lang).toBe('he-IL');
  await untilLive(FIRST_SIGN);
  act(() => {
    Listener.last?.onresult?.({ resultIndex: 0, results: [[{ transcript: 'עצור' }]] });
  });
  await tick(0);
  expect(lamps()).toBe('1/13');
});

test('leaving the page in the middle of the game stops it, with no error', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const app = await open();
  await toTheGame();
  await untilLive(FIRST_NORMAL);
  app.unmount();
  /* The run's timers fire into nothing: no error, and nothing is drawn */
  await tick(60_000);
  expect(screen.queryByRole('button', { name: '✋ עצור!' })).not.toBeInTheDocument();
});

test('the dial of time is a slider at the end: the arrow keys turn it back a day at a time, and the past sends', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await playWeek();
  /* Why the signs go back is a popup over the machine; the dial wakes when it closes */
  expect(screen.getByRole('dialog', { name: 'למה לשלוח את זה לעבר?' })).toBeInTheDocument();
  expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  await click('הבנתי, לגלגל ▸');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const dial = screen.getByRole('slider', { name: 'גלגל הזמן' });
  const last = Number(dial.getAttribute('aria-valuemax'));
  expect(dial).toHaveAttribute('aria-valuenow', String(last));
  /* Until the first turn a hand shows how; the arrow of the way back stays until the past */
  expect(document.querySelector('.dial-hand')).toBeInTheDocument();
  expect(document.querySelector('.dial-way')).toBeInTheDocument();
  fireEvent.keyDown(dial, { key: 'ArrowLeft' });
  await tick(0);
  expect(dial).toHaveAttribute('aria-valuenow', String(last - 1));
  expect(document.querySelector('.dial-hand')).not.toBeInTheDocument();
  expect(document.querySelectorAll('.notch[data-gone="true"]')).toHaveLength(1);
  fireEvent.keyDown(dial, { key: 'ArrowRight' });
  await tick(0);
  expect(dial).toHaveAttribute('aria-valuenow', String(last));
  fireEvent.keyDown(dial, { key: 'Home' });
  await tick(0);
  expect(dial).toHaveAttribute('aria-valuetext', 'העבר');
  await tick(700);
  expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  expect(guide()).toBe('סימני האזהרה בדרך לעבר');
});

test('each step of the tour lights the part of the machine it speaks of: the screen, the stop button, the dial', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  await click('להדליק את המכונה');
  await click('כן, אני אעזור ▸');
  const lit = () => [...document.querySelectorAll('[data-spot="true"]')].map((part) => part.className);
  expect(lit()).toEqual(['bezel']);
  await click('הבא ▸');
  expect(lit()).toEqual(['controls']);
  expect(screen.getByRole('button', { name: '✋ עצור!' })).toBeInTheDocument();
  await click('הבא ▸');
  expect(lit()).toEqual(['part dial']);
  await click('הבנתי, מתחילים ▸');
  expect(lit()).toEqual([]);
});

test('"how to play" stops the time: the message stays, nothing is caught, and it goes on from there', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  await toTheGame();
  await untilLive(FIRST_SIGN);
  await click('איך משחקים');
  await tick(60_000);
  expect(live()).toBe(FIRST_SIGN);
  /* The space key, on the page itself */
  fireEvent.keyDown(document.body, { code: 'Space' });
  expect(lamps()).toBe('0/13');
  await click('הבנתי');
  await tick(TICK_MS);
  expect(live()).toBe(FIRST_SIGN);
  stop();
  expect(lamps()).toBe('1/13');
  await tick(20_000);
  expect(live()).not.toBe(FIRST_SIGN);
});
