import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { beeKingdom } from '../../../content/he/bee-kingdom.ts';
import { landOn, onlyCreature, touchFromSide } from '../../../test/kingdom-moves.ts';
import { renderApp } from '../../../test/render.tsx';
import { beeKingdomOf } from '../../../test/bee-kingdoms.ts';
import { mockStudentApi, type StudentApiOptions } from '../../../test/student-api.ts';
import { KingdomGame } from './kingdom-game.ts';
import type { TruthLens } from './truth-lens.ts';

/* jsdom has no WebGL: the 3D view is a fake that draws nothing. It says whether the browser can draw, keeps the
   open worlds the map would show, and moves the lens as the real one does, on a 1000 × 600 screen */
const fake = vi.hoisted(() => ({ supported: true, open: [] as boolean[] }));
vi.mock('./kingdom-view.ts', () => ({
  KingdomView: class {
    static isSupported = () => fake.supported;
    resize() {
      /* nothing to size */
    }
    setPictures() {
      /* nothing to show them on */
    }
    showOpen(isOpen: (world: number) => boolean) {
      fake.open = [0, 1, 2, 3].map(isOpen);
    }
    draw(game: KingdomGame, _chosen: number, lens: TruthLens) {
      if (game.state === 'play') lens.frame(1000, 600, false, null);
      else lens.close();
    }
    gameToScreen() {
      return { x: 500, y: 300 };
    }
    dispose() {
      /* nothing to let go */
    }
  },
}));

type User = ReturnType<typeof userEvent.setup>;

const [GARDEN, CITY] = beeKingdom.worlds;

beforeEach(() => {
  fake.supported = true;
  fake.open = [];
  vi.spyOn(Math, 'random').mockReturnValue(0.42);
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Lets the game run for `ms` of frames (16 ms each) */
const run = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/** Something done to the game outside the page, as the game's own step does it */
const inGame = (change: () => void) => {
  act(change);
};

/** The page, from its brief to the world map */
async function toMap(user: User, options: StudentApiOptions = {}, unitId = 'stranger') {
  const api = mockStudentApi(options);
  renderApp(`/units/${unitId}/stages/2`);
  await user.click(await screen.findByRole('button', { name: 'למפת העולם' }));
  await screen.findByRole('button', { name: 'לשחק' });
  return api;
}

/** From the map into the world chosen; gives the game */
async function playWorld(user: User) {
  const start = vi.spyOn(KingdomGame.prototype, 'startWorld');
  await user.click(screen.getByRole('button', { name: 'לשחק' }));
  const game = start.mock.contexts.at(-1);
  if (!(game instanceof KingdomGame)) throw new Error('No world started');
  await run(32);
  return game;
}

/** The world is finished: every creature decided, and QueenB at the hive */
function reachHive(game: KingdomGame) {
  inGame(() => {
    for (const creature of game.creatures) creature.state = 'gone';
    Object.assign(game.player, { x: game.goal + 4, vx: 0 });
    game.step();
  });
}

const worldName = () => document.querySelector('#mname')?.textContent;

test('the brief, then the map: the first world chosen and open, the next one locked', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  mockStudentApi();
  renderApp('/units/stranger/stages/2');
  expect(await screen.findByRole('heading', { name: beeKingdom.brief.title })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /רמה בסיסית/ })).toHaveAttribute('aria-pressed', 'true');

  await user.click(screen.getByRole('button', { name: 'למפת העולם' }));
  const play = await screen.findByRole('button', { name: 'לשחק' });
  expect(screen.queryByRole('heading', { name: beeKingdom.brief.title })).not.toBeInTheDocument();
  expect(worldName()).toBe(`עולם 1 · ${GARDEN.name}`);
  expect(play).toHaveFocus();
  expect(fake.open).toEqual([true, false, false, false]);

  await user.click(screen.getByRole('button', { name: 'העולם הבא' }));
  expect(worldName()).toBe(`עולם 2 · ${CITY.name}`);
  expect(screen.getByText('נפתח אחרי העולם הקודם')).toBeInTheDocument();
  expect(play).toBeDisabled();
});

test('the worlds saved open the next one, and the map starts there', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user, { stageState: { 'stranger/worlds': 1 } });
  expect(worldName()).toBe(`עולם 2 · ${CITY.name}`);
  expect(fake.open).toEqual([true, true, false, false]);
});

test('every world is open with the map’s switch, and Enter and the arrows choose on the map', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user, { player: { allStagesOpen: true } });
  expect(fake.open).toEqual([true, true, true, true]);
  expect(worldName()).toMatch(/^עולם 4/);
  /* In Hebrew the next world is to the left */
  fireEvent.keyDown(document, { key: 'ArrowRight' });
  expect(worldName()).toMatch(/^עולם 3/);
  const start = vi.spyOn(KingdomGame.prototype, 'startWorld');
  fireEvent.keyDown(document, { key: 'Enter' });
  expect(start).toHaveBeenCalledWith(2);
});

test('a world opens with its line, the lens on; L and the lens button turn it off and on', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user);
  await playWorld(user);
  expect(screen.getByText(GARDEN.intro.title, { selector: '.msg b' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'לשחק' })).not.toBeInTheDocument();
  const lensButton = screen.getByRole('button', { name: 'עדשה: פועלת' });
  expect(lensButton).toHaveAttribute('aria-pressed', 'true');
  fireEvent.keyDown(document, { key: 'ל', code: 'KeyL' });
  expect(lensButton).toHaveAccessibleName('עדשה: כבויה');
  expect(lensButton).toHaveAttribute('aria-pressed', 'false');
  await user.click(lensButton);
  expect(lensButton).toHaveAccessibleName('עדשה: פועלת');
  expect(screen.getByText('צוף 0')).toBeInTheDocument();
  expect(screen.getByText('הודעות 0/11')).toBeInTheDocument();
});

test('the keys move QueenB while the game is shown, and let go when the window loses the focus', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user);
  const game = await playWorld(user);
  fireEvent.keyDown(document, { key: 'd' });
  expect(game.keys.R).toBe(true);
  fireEvent.keyUp(document, { key: 'd' });
  expect(game.keys.R).toBe(false);
  fireEvent.keyDown(document, { key: ' ' });
  fireEvent.blur(window);
  expect(game.keys.J).toBe(false);
  fireEvent.pointerDown(screen.getByRole('button', { name: 'שמאלה' }));
  expect(game.keys.L).toBe(true);
  fireEvent.pointerUp(screen.getByRole('button', { name: 'שמאלה' }));
  expect(game.keys.L).toBe(false);
});

test('on an Arabic or a Hebrew keyboard the same keys move QueenB, by their place on the keyboard', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user);
  const game = await playWorld(user);
  for (const [key, code, move] of [
    ['ي', 'KeyD', 'R'],
    ['ش', 'KeyA', 'L'],
    ['ص', 'KeyW', 'J'],
    ['ג', 'KeyD', 'R'],
  ] as const) {
    fireEvent.keyDown(document, { key, code });
    expect(game.keys[move], key).toBe(true);
    fireEvent.keyUp(document, { key, code });
    expect(game.keys[move], key).toBe(false);
  }
});

test('the nearest message shows over its creature; under the lens, its warning signs', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user);
  const game = await playWorld(user);
  inGame(() => {
    onlyCreature(game, 6, {
      from: 'מנהל המשחק',
      text: 'שלחו לי את הסיסמה שלכם',
      flag: true,
      sign: 'בקשת סיסמה',
      words: 'הסיסמה',
    });
  });
  /* The lens away from the bubble (jsdom puts every box at 0, 0) */
  fireEvent.pointerMove(screen.getByRole('img', { name: 'משחק הדבורה' }), { clientX: 900, clientY: 500 });
  await run(100);
  const bubble = document.querySelector('.bubble');
  expect(bubble).toHaveTextContent('שלחו לי את הסיסמה שלכם');
  expect(bubble).not.toHaveClass('scan');
  expect(bubble?.querySelector('mark')).toBeNull();

  fireEvent.pointerMove(screen.getByRole('img', { name: 'משחק הדבורה' }), { clientX: 0, clientY: 0 });
  await run(100);
  expect(bubble).toHaveClass('scan');
  expect(bubble?.querySelector('mark')).toHaveTextContent('הסיסמה');
  expect(bubble?.querySelector('.finds')).toHaveTextContent('בקשת סיסמה');
  expect(bubble?.querySelector('.finds')).not.toHaveTextContent(/לא מצא/);
});

test('a decision: its line and why, and XP for a right one', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user);
  const game = await playWorld(user);
  inGame(() => {
    touchFromSide(game, onlyCreature(game, 6, { flag: false, why: 'זו חברה מהכיתה' }));
  });
  expect(await screen.findByText('הודעה בטוחה התקבלה')).toBeInTheDocument();
  expect(screen.getByText('זו חברה מהכיתה')).toBeInTheDocument();
  expect(screen.getByText('15 XP')).toBeInTheDocument();
});

test('the last heart lost: "try again" plays the world again', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user);
  const game = await playWorld(user);
  inGame(() => {
    game.hearts = 1;
    landOn(game, onlyCreature(game, 6, { flag: false }));
  });
  expect(screen.getByText('אוי, זו הייתה הודעה בטוחה')).toBeInTheDocument();
  await run(1000);
  const card = screen.getByRole('dialog', { name: 'הדבורה צריכה מנוחה' });
  const retry = within(card).getByRole('button', { name: 'לנסות שוב' });
  expect(retry).toHaveFocus();
  const start = vi.spyOn(KingdomGame.prototype, 'startWorld');
  await user.click(retry);
  expect(start).toHaveBeenCalledWith(0);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('a world finished is saved and opens the next; the summary shows the numbers and the mistakes', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  const api = await toMap(user);
  const game = await playWorld(user);
  inGame(() => {
    touchFromSide(game, onlyCreature(game, 6, { text: 'בוא ניפגש לבד', flag: true, why: 'זר מבקש להיפגש' }));
  });
  reachHive(game);
  const card = await screen.findByRole('dialog', { name: GARDEN.completed });
  expect(within(card).getByText('החלטות נכונות 0/1')).toBeInTheDocument();
  expect(within(card).getByText(`נפתח עולם חדש: ${CITY.name}`)).toBeInTheDocument();
  await waitFor(() => {
    expect(api.stageState['stranger/worlds']).toBe(1);
  });

  await user.click(within(card).getByRole('button', { name: 'לסיכום השלב' }));
  expect(await screen.findByRole('heading', { name: 'השלב הושלם!' })).toBeInTheDocument();
  const stats = document.querySelector('#stats');
  expect(stats).toHaveTextContent('0טיפות צוף');
  expect(stats).toHaveTextContent('1טעויות');
  const mistake = screen.getByRole('listitem');
  expect(mistake).toHaveTextContent('בוא ניפגש לבד');
  expect(mistake).toHaveTextContent('קיבלת דגל אדום · זר מבקש להיפגש');
  expect(screen.getByText(beeKingdom.end.key)).toBeInTheDocument();
  /* 30 for the end and the nectar */
  expect(document.querySelector('#xpEnd')).toHaveTextContent('30 XP');
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/stranger/2 {"xp":30}');
  });
  expect(screen.getByRole('link', { name: /לשלב 3/ })).toBeInTheDocument();
});

test('the next world from the card, and "play again" from the end starts at the map', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user);
  const game = await playWorld(user);
  reachHive(game);
  const start = vi.spyOn(KingdomGame.prototype, 'startWorld');
  await user.click(await screen.findByRole('button', { name: 'לעולם הבא' }));
  expect(start).toHaveBeenCalledWith(1);
  expect(screen.getByText(CITY.intro.title, { selector: '.msg b' })).toBeInTheDocument();

  reachHive(game);
  await user.click(await screen.findByRole('button', { name: 'לסיכום השלב' }));
  expect(await screen.findByRole('heading', { name: 'השלב הושלם בלי טעויות!' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'מה כדאי לזכור' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'לשחק שוב' }));
  expect(await screen.findByRole('button', { name: 'לשחק' })).toBeInTheDocument();
  expect(worldName()).toMatch(/^עולם 3/);
});

test('a unit in the template plays its own messages, and its city opens with the line for units', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user, { player: { allStagesOpen: true } }, 'bully');
  await user.click(screen.getByRole('button', { name: 'העולם הקודם' }));
  await user.click(screen.getByRole('button', { name: 'העולם הקודם' }));
  const game = await playWorld(user);
  expect(game.world).toBe(1);
  expect(screen.getByText(beeKingdom.cityIntro.title, { selector: '.msg b' })).toBeInTheDocument();
  expect(game.creatures.every((creature) => creature.message.text.startsWith('הודעה רגילה'))).toBe(true);
});

test('another topic, only in data: the same game plays its messages, its own opening for the city, and its lesson', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  const s2 = beeKingdomOf('missing-package', 'he');
  await toMap(user, { player: { allStagesOpen: true } }, 'missing-package');
  await user.click(screen.getByRole('button', { name: 'העולם הקודם' }));
  await user.click(screen.getByRole('button', { name: 'העולם הקודם' }));
  const game = await playWorld(user);
  expect(game.world).toBe(1);
  /* The city's own line: the game's title, the unit's text */
  expect(screen.getByText(CITY.intro.title, { selector: '.msg b' })).toBeInTheDocument();
  expect(screen.getByText(s2.worlds?.[0]?.opening ?? '')).toBeInTheDocument();
  const own = new Set((s2.messages ?? []).map(({ text }) => text));
  expect(game.creatures.length).toBeGreaterThan(0);
  expect(game.creatures.every((creature) => own.has(creature.message.text))).toBe(true);
  /* Nothing of Noa's story is in it */
  expect(game.creatures.some((creature) => creature.message.text.includes('דני'))).toBe(false);

  reachHive(game);
  await user.click(await screen.findByRole('button', { name: 'לסיכום השלב' }));
  expect(await screen.findByText(s2.lesson ?? '')).toBeInTheDocument();
});

test('without WebGL the screen says so, and the game says it when it starts', async () => {
  fake.supported = false;
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user);
  expect(screen.getByText('הדפדפן הזה לא תומך בתלת־ממד.')).toBeInTheDocument();
  expect(screen.getByText('אין תלת־ממד')).toBeInTheDocument();
});

test('"how to play" stops the world and lets go of the keys; it goes on when it closes', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
  await toMap(user);
  const game = await playWorld(user);
  fireEvent.keyDown(document, { key: 'ArrowRight' });
  await run(200);
  await user.click(screen.getByRole('button', { name: 'איך משחקים' }));
  const { t } = game;
  const { x } = game.player;
  await run(3000);
  expect(game.t).toBe(t);
  expect(game.player.x).toBe(x);
  await user.click(screen.getByRole('button', { name: 'הבנתי' }));
  await run(200);
  expect(game.t).toBeGreaterThan(t);
  /* No jump over the time it stood */
  expect(game.t - t).toBeLessThan(30);
});
