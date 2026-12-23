import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { renderApp } from '../../../test/render.tsx';
import { mockStudentApi, score } from '../../../test/student-api.ts';
import * as sounds from '../../../sound/sounds.ts';
import { resetMeasureTextForTests } from './measure-text.ts';
import { RULES, SwarmGame } from './swarm-game.ts';

/* The unit `stranger` (Noa's) plays its own Swarm: Maya, a girl, with her actions and lesson. `missing-package` plays
   another topic's: Yuval, a boy. The test unit `bully` is in the template and brings its own friend, actions and lesson.
   The game runs on the screen's frames: here they are fake (16 ms each), and the chance is always 0.42 */

type User = ReturnType<typeof userEvent.setup>;

const ARENA = { width: 1000, height: 700 };

beforeEach(() => {
  /* jsdom has no canvas: a context that draws nothing, and every text 100 px wide */
  const context = new Proxy(
    {},
    {
      get: (_, key) => () => {
        if (key === 'measureText') return { width: 100 };
        if (key === 'createLinearGradient' || key === 'createRadialGradient')
          return { addColorStop: vi.fn() };
        return undefined;
      },
      set: () => true,
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => context as never);
  vi.stubGlobal(
    'Path2D',
    class {
      moveTo = vi.fn();
      quadraticCurveTo = vi.fn();
      closePath = vi.fn();
    },
  );
  /* Nor layout: the arena is 1000 × 700 */
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(ARENA.width);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(ARENA.height);
  vi.spyOn(Math, 'random').mockReturnValue(0.42);
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  resetMeasureTextForTests();
});

/** Lets the game run for `ms` of frames */
const run = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

const open = async (unitId = 'stranger') => {
  renderApp(`/units/${unitId}/stages/4`);
  return screen.findByRole('button', { name: 'לעוף עם QueenB' });
};

/** The game the page plays now: the one that was last told to fly */
function currentGame(fly: { mock: { contexts: unknown[] } }): SwarmGame {
  const game = fly.mock.contexts.at(-1);
  if (!(game instanceof SwarmGame)) throw new Error('No game flies');
  return game;
}

/** From the brief to the flight: "fly with QueenB" */
async function startFlight(user: User, unitId = 'stranger') {
  const go = vi.spyOn(SwarmGame.prototype, 'go');
  await open(unitId);
  await user.click(screen.getByRole('button', { name: 'לעוף עם QueenB' }));
  return () => currentGame(go);
}

const timeLeft = () => document.querySelector('#hTime')?.textContent;

/** Plays until the time to collect is over, then flies to the friend and waits for the end */
async function flyToFriend(game: () => SwarmGame, seconds: number) {
  await run(seconds * 1000 + 500);
  const friend = game().f;
  if (!friend) throw new Error('The friend did not come');
  /* jsdom has no layout: the arena starts at 0, 0 of the page */
  fireEvent.pointerDown(screen.getByRole('img', { name: /זירת המשחק/ }), {
    clientX: friend.x,
    clientY: friend.y,
    pointerId: 1,
  });
  await run(10_000);
  return screen.findByRole('heading', { level: 2, name: /לא לבד|נחיל שלם/ });
}

test('the brief: QueenB and the game’s name, the scenario, how to play, and no levels to choose from', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  expect(screen.getByRole('heading', { level: 2, name: 'נחיל העזרה' })).toBeInTheDocument();
  expect(document.querySelector('#brief .brief-bee svg')).toBeInTheDocument();
  expect(document.querySelector('#scen')).toHaveTextContent('מאיה מהכיתה מדברת כבר כמה שבועות');
  const how = within(screen.getByRole('region', { name: 'איך משחקים?' }));
  expect(how.getByRole('img', { name: /הדגמה: QueenB עפה אל בועה שעוזרת/ })).toBeInTheDocument();
  expect(how.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    'עוזרת? נוגעיםעכבר, אצבע או חיציםעכבר או חיצים',
    /* With a touch screen, and without one: the page's CSS shows one of them */
    'רווחלא עוזרת? יורים דבשכפתור הדבש או רווחמקש הרווח',
  ]);
  /* Only to watch */
  expect(how.queryByRole('button')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /רמה/ })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /מעבר לתצוגה כהה/ })).toBeInTheDocument();
});

test('the demo plays its two actions over and over, and counts for nothing', async () => {
  const splat = vi.fn();
  const createSounds = sounds.createSounds;
  vi.spyOn(sounds, 'createSounds').mockImplementation(() => ({ ...createSounds(), splat }));
  mockStudentApi({ player: { beeChosen: true } });
  await open();
  const shown = () =>
    [...document.querySelectorAll('.how-keys li')].findIndex(
      (item) => item.getAttribute('data-on') === 'true',
    );
  await run(1500);
  expect(shown()).toBe(0);
  await run(3500);
  expect(shown()).toBe(1);
  await run(5000);
  expect(shown()).toBe(0);
  expect(splat).not.toHaveBeenCalled();
  expect(document.querySelector('#xp')).toHaveAttribute('data-xp', '0');
});

test('the start button begins the game at once, with no card before it', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await open();
  await user.click(screen.getByRole('button', { name: 'לעוף עם QueenB' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  /* The start button is gone: the keyboard goes on from the game, not from the top of the page */
  expect(document.querySelector('#game')).toHaveFocus();
  expect(timeLeft()).toBe('זמן 1:20');
  await run(3500);
  expect(timeLeft()).toBe('זמן 1:17');
  expect(document.querySelector('#hSwarm')).toHaveTextContent('נחיל 0');
});

test('WASD move QueenB on a Latin, a Hebrew or an Arabic keyboard', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await startFlight(user);
  const press = vi.spyOn(SwarmGame.prototype, 'press');
  for (const [key, code, direction] of [
    ['a', 'KeyA', 'L'],
    ['ש', 'KeyA', 'L'],
    ['ش', 'KeyA', 'L'],
    ['ي', 'KeyD', 'R'],
    ['ص', 'KeyW', 'U'],
    ['س', 'KeyS', 'D'],
  ] as const) {
    press.mockClear();
    fireEvent.keyDown(document, { key, code });
    fireEvent.keyUp(document, { key, code });
    expect(press.mock.calls, key).toEqual([
      [direction, true],
      [direction, false],
    ]);
  }
});

test('a pause: from its button, P, Escape and a hidden tab; the time stands while it lasts', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await startFlight(user);
  await run(2000);

  await user.click(screen.getByRole('button', { name: 'הפסקה' }));
  const paused = screen.getByRole('dialog', { name: 'הפסקה' });
  const before = timeLeft();
  await run(5000);
  expect(timeLeft()).toBe(before);
  await user.click(within(paused).getByRole('button', { name: 'להמשיך' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  await user.keyboard('p');
  expect(screen.getByRole('dialog', { name: 'הפסקה' })).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(screen.getByRole('dialog', { name: 'הפסקה' })).toBeInTheDocument();
});

test('QueenB’s bee: out of the way while flying; pressing it pauses the game, and the pause stays when the chat closes', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await open();
  expect(document.body).not.toHaveClass('playing');
  const bee = await screen.findByRole('button', { name: 'לדבר עם QueenB' });
  await user.click(screen.getByRole('button', { name: 'לעוף עם QueenB' }));
  await run(2000);
  expect(document.body).toHaveClass('playing');

  await user.click(bee);
  expect(document.body).not.toHaveClass('playing');
  const paused = screen.getByRole('dialog', { name: 'הפסקה' });
  const before = timeLeft();
  await run(4000);
  expect(timeLeft()).toBe(before);
  /* Typing to her does not move QueenB or pause again: P is a letter in her field */
  const field = screen.getByRole('textbox', { name: 'הודעה ל־QueenB' });
  await user.type(field, 'pa');
  expect(field).toHaveValue('pa');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: "צ'אט עם QueenB" })).not.toBeInTheDocument();
  expect(paused).toBeInTheDocument();
  expect(document.body).not.toHaveClass('playing');
  await user.click(within(paused).getByRole('button', { name: 'להמשיך' }));
  expect(document.body).toHaveClass('playing');
});

test('honey with no bubble near says so', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await startFlight(user);
  await user.click(screen.getByRole('button', { name: 'לירות דבש לעבר הבועה הקרובה' }));
  expect(document.querySelector('#fbBox')).toHaveTextContent('אין בועה קרובה');
});

test('the honey button shoots once for a press, and also from the keyboard', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await startFlight(user);
  const shoot = vi.spyOn(SwarmGame.prototype, 'shootHoney');
  const button = screen.getByRole('button', { name: 'לירות דבש לעבר הבועה הקרובה' });
  /* A second finger, while the first steers, sends no click */
  fireEvent.pointerDown(button, { pointerId: 2, button: 0 });
  expect(shoot).toHaveBeenCalledTimes(1);
  await user.click(button);
  expect(shoot).toHaveBeenCalledTimes(2);
  button.focus();
  await user.keyboard('{Enter}');
  expect(shoot).toHaveBeenCalledTimes(3);
});

test.each([
  ['splats on a harmful bubble', false, 1],
  ['does not splat on a helpful one, which stays', true, 0],
])('honey %s', async (_name, good, splats) => {
  const splat = vi.fn();
  const createSounds = sounds.createSounds;
  vi.spyOn(sounds, 'createSounds').mockImplementation(() => ({ ...createSounds(), splat }));
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  const game = (await startFlight(user))();
  const action = (good ? game.squad.helpful : game.squad.harmful)[0];
  if (!action) throw new Error('No action');
  game.bubbles.push({
    ...game.layout(action.text),
    item: { ...action, i: 0 },
    good,
    x: game.q.x - 160,
    y: game.q.y,
    vx: 0,
    vy: 0,
    age: 5,
    ph: 0,
    st: 'live',
    pt: 0,
  });
  await user.click(screen.getByRole('button', { name: 'לירות דבש לעבר הבועה הקרובה' }));
  expect(splat).not.toHaveBeenCalled();
  await run(600);
  expect(splat).toHaveBeenCalledTimes(splats);
});

test('the end: the friend comes when the time is over, QueenB flies to her, and the XP is saved', async () => {
  /* The other stages are done, so the last score finishes the unit */
  const api = mockStudentApi({
    player: { beeChosen: true },
    scores: [1, 2, 3].map((stage) => score('stranger', stage as 1 | 2 | 3, 50)),
  });
  const user = userEvent.setup();
  const game = await startFlight(user);
  await run(RULES.seconds * 1000 + 500);
  expect(timeLeft()).toBe('אל מאיה');
  expect(document.querySelector('#honeyBtn')).not.toBeVisible();

  await flyToFriend(game, 0);
  const end = document.querySelector<HTMLElement>('#end');
  if (!end) throw new Error('No end');
  expect(within(end).getByRole('img', { name: /דירוג/ })).toBeInTheDocument();
  expect(end.querySelector('.key')).toHaveTextContent('עזרה היא עבודת צוות');
  /* After the last stage, the way on is the certificate, once the score is saved */
  expect(await within(end).findByRole('link', { name: 'לתעודה שלי' })).toHaveAttribute(
    'href',
    '/units/stranger/certificate',
  );
  const xp = /\d+/.exec(end.querySelector('#xpEnd')?.textContent ?? '')?.[0];
  await waitFor(() => {
    expect(api.changes).toContain(`PUT /api/me/scores/stranger/4 {"xp":${String(xp)}}`);
  });
});

test('play again: a new game at once, with the time full and no bees', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  const game = await startFlight(user);
  await flyToFriend(game, RULES.seconds);
  await user.click(screen.getByRole('button', { name: 'לשחק שוב' }));
  expect(timeLeft()).toBe('זמן 1:20');
  expect(document.querySelector('#hSwarm')).toHaveTextContent('נחיל 0');
});

test('another topic, only in data: Missing Package plays its own boy, actions and lesson, and the texts for a boy', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await open('missing-package');
  expect(document.querySelector('#scen')).toHaveTextContent('יובל הזמין נעליים');
  expect(document.querySelector('#brief')).not.toHaveTextContent('מאיה');
  const go = vi.spyOn(SwarmGame.prototype, 'go');
  await user.click(screen.getByRole('button', { name: 'לעוף עם QueenB' }));
  await flyToFriend(() => currentGame(go), RULES.seconds);
  expect(document.querySelector('#end .key')).toHaveTextContent('מי שמבקש כסף בהודעה');
});

test('a unit in the template plays its own friend, actions and lesson', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await open('bully');
  expect(document.querySelector('#scen')).toHaveTextContent('יואב מקבל הודעות פוגעות בקבוצה');
  const go = vi.spyOn(SwarmGame.prototype, 'go');
  await user.click(screen.getByRole('button', { name: 'לעוף עם QueenB' }));
  await flyToFriend(() => currentGame(go), RULES.seconds);
  const end = document.querySelector<HTMLElement>('#end');
  expect(end?.querySelector('.key')).toHaveTextContent('שיעור על עזרה');
  expect(end?.querySelector('#lMore')).toHaveTextContent('לעזור');
  expect(end?.querySelector('#lGood')).toBeNull();
});

test('"how to play" pauses the flight, and the pause stays when it closes, also with Escape', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  await startFlight(user);
  await run(2000);
  await user.click(screen.getByRole('button', { name: 'איך משחקים' }));
  const before = timeLeft();
  /* On the button: in a browser the focus cannot leave the modal dialog, and jsdom has none */
  const close = screen.getByRole('button', { name: 'הבנתי' });
  fireEvent.keyDown(close, { key: 'Escape', code: 'Escape' });
  await user.click(close);
  await run(3000);
  expect(timeLeft()).toBe(before);
  const paused = screen.getByRole('dialog', { name: 'הפסקה' });
  await user.click(within(paused).getByRole('button', { name: 'להמשיך' }));
  await run(3000);
  expect(timeLeft()).not.toBe(before);
});
