// The pages to look at: each with a player set up through the API, and what she does before the screenshot.
// screens/screens.spec.ts compares each with a screenshot made earlier on the same computer.
import { expect, type Page } from '@playwright/test';
import { openMap, playWorld } from './kingdom.ts';
import type { TestPlayer } from './player.ts';
import { friendSpot, untilShown } from './swarm.ts';

export interface Scenario {
  name: string;
  path: string;
  /** The same, through the API; a page that needs no player has none */
  setUp?: (player: TestPlayer) => Promise<void>;
  /** Something on the page that says it is ready */
  ready: (page: Page) => ReturnType<Page['locator']>;
  /** What the player does before the screenshot */
  act?: (page: Page) => Promise<void>;
  /** The same "random" numbers on every run (a shuffle, QueenB's line), and Playwright's clock instead of time */
  fixedChance?: boolean;
  /**
   * A canvas drawn on every frame (stages 2 and 4): chance fixed, and a clock paused at the same time on
   * every run, so the same frames are drawn when a test moves the clock
   */
  frames?: true;
  /** A long act (a whole stage): three times Playwright's usual time limit */
  slow?: true;
  /** A 3D scene drawn with WebGL (stage 2): tagged, so it runs one at a time, and not on GitHub (playwright.config.ts) */
  webgl?: true;
  /** A screen of another size than the desktop's (a phone) */
  viewport?: { width: number; height: number };
}

const withProgress = async (player: TestPlayer) => {
  await player.update({ beeChosen: true });
  await player.saveScore('stranger', 1, 40);
  await player.saveScore('stranger', 2, 25);
};

/* Stage 1 of a unit in the template, with QueenB chosen */
const STAGE_1_GENERIC = {
  path: '/units/bully/stages/1',
  setUp: async (player: TestPlayer) => {
    await player.update({ beeChosen: true, currentUnitId: 'bully' });
  },
};

/* Stage 1 of the unit "feed", which has a page of its own */
const STAGE_1_FEED = {
  path: '/units/feed/stages/1',
  setUp: async (player: TestPlayer) => {
    await player.update({ beeChosen: true, currentUnitId: 'feed' });
  },
};

/** Starts the investigation in `level`, once QueenB is drawn */
async function startFeed(page: Page, level: 'easy' | 'hard') {
  await page.locator('#brief .qbb svg').waitFor();
  await page.locator(`[data-mode="${level}"]`).click();
  await page.locator('#go').click();
}

/* Stage 1 of the unit "stranger", the default unit */
export const STAGE_1 = {
  path: '/units/stranger/stages/1',
  setUp: async (player: TestPlayer) => {
    await player.update({ beeChosen: true });
  },
};

/** Starts the investigation of stage 1, once QueenB is drawn: one mode, and the phone opens unlocked */
export async function startCase(page: Page) {
  await page.locator('#brief .qbb svg').waitFor();
  await page.locator('#startBtn').click();
}

/** Opens an app of Noa's phone from the home screen, and in it the thread, profile, photo or note `arg` */
export async function openApp(page: Page, app: string, arg?: string) {
  await page.locator('#homeBtn').click();
  await page.locator(`.apps [data-go="${app}"]`).click();
  if (arg) await page.locator(`#view [data-go="${app}"][data-arg="${arg}"]`).click();
}

/** Puts items of several kinds on the board (evidence and a distractor), links two of them, and goes back to the
    top. Items are found by their IDs, which do not depend on the language */
async function fillBoard(page: Page) {
  const collect = (id: string) => page.locator(`[data-collect="${id}"]`).click();
  await startCase(page);
  /* Noa's public profile photo, and Dani's gift behind Pixo's bell */
  await openApp(page, 'pixo');
  await collect('profile');
  await openApp(page, 'pixo', 'notifications');
  await collect('gift');
  /* The basketball post, which links to nothing */
  await openApp(page, 'instagram', 'post-2');
  await collect('post-2');
  /* Dani's message naming Noa's school */
  await openApp(page, 'messages', 'dani');
  await collect('school-msg');
  await page.locator('[data-connect="profile"]').click();
  await page.locator('[data-connect="school-msg"]').click();
  /* The explanations are shuffled, and in the test language their text is not known here: each is tried */
  const options = page.locator('.link-option input');
  for (let option = 0; (await page.locator('#links .linked').count()) === 0; option++) {
    await options.nth(option).check();
    await page.locator('#linkEditor [type="submit"]').click();
  }
  await expect(page.locator('#links .linked')).toHaveCount(1);
  /* The links found are folded under their title: opened, the link is shown */
  await page.locator('details:has(#links) > summary').click();
  /* A collected item flies to the board; under load the last one may still be on its way */
  await expect(page.locator('.fly')).toHaveCount(0);
  /* Where the clicks scrolled the phone's screen depends on when its pictures loaded */
  await page.locator('#view').evaluate((view) => {
    view.scrollTop = 0;
  });
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

/** Finds the six clues in Pixo (enough in the basic level) and goes on to fix the feed, once nothing moves */
async function toFixFeed(page: Page) {
  await startFeed(page, 'easy');
  await page.locator('[data-app="pixo"]').first().click();
  /* "Sponsored" on the shop's post; the note behind it is the same clue */
  await page.locator('.adtag').click();
  await page.locator('[data-bts="0"]').click();
  await page.locator('[data-clue="edited"]').click();
  await page.locator('[data-bts="2"]').click();
  await page.locator('#pi2 [data-clue="highlight"]').click();
  await page.locator('[data-why="2"]').click();
  await page.locator('[data-clue="algo"]').click();
  await page.locator('[data-tab="me"]').click();
  await page.locator('[data-clue="deleted"]').click();
  await page.locator('[data-tab="act"]').click();
  await page.locator('[data-clue="likes"]').click();
  await page.locator('#finish:enabled').click();
  await expect(page.locator('.fly')).toHaveCount(0);
  await expect(page.locator('.toast.on')).toHaveCount(0, { timeout: 10_000 });
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

/* Stage 2 of the Stranger unit: a player who has finished one world, and one who has finished three */
const STAGE_2 = {
  path: '/units/stranger/stages/2',
  setUp: async (player: TestPlayer) => {
    await player.update({ beeChosen: true });
    await player.saveStageState('stranger', 'worlds', 1);
  },
};
const STAGE_2_LATER = {
  ...STAGE_2,
  setUp: async (player: TestPlayer) => {
    await player.update({ beeChosen: true });
    await player.saveStageState('stranger', 'worlds', 3);
  },
};

/** World `world` of stage 2 played 3 seconds after the brief showed, and `ms` of it */
async function playKingdom(page: Page, world: number, ms: number) {
  const shown = await openMap(page);
  await playWorld(page, shown, world, 3000);
  await page.clock.runFor(ms);
}

/* Stage 4 of the Stranger unit */
const STAGE_4 = {
  path: '/units/stranger/stages/4',
  setUp: async (player: TestPlayer) => {
    await player.update({ beeChosen: true });
  },
};

/* The clock of a `frames` scenario: Playwright's clock goes on from one page to the next, so each side gets its own.
   It runs from its start until it is paused, so the pause is a few seconds later: a busy machine (WebGL drawn in
   software, by several workers) can take more than a second between the two */
const CLOCK_START = new Date('2026-12-01T10:00:00Z');
const CLOCK_PAUSED = new Date('2026-12-01T10:00:05Z');
/* Both pages say "fly!" at this moment of their clock, so the same frames follow */
const FLY_AT_MS = 5000;
/* QueenB's pictures are made from SVG, which the browser decodes on its own time, not the page's clock */
const PICTURES_MS = 400;

/** The arena of stage 4 behind its "ready?" card, in the basic level, at FLY_AT_MS of the page's clock */
async function openArena(page: Page) {
  await untilShown(page, page.locator('#brief .qbb svg'));
  await page.locator('#go').click();
  await untilShown(page, page.locator('.over .card'));
  await page.waitForTimeout(PICTURES_MS);
  const now = await page.evaluate(() => performance.now());
  await page.clock.runFor(Math.max(0, Math.round(FLY_AT_MS - now)));
}

/** "Fly!", and `ms` of the game */
async function fly(page: Page, ms: number) {
  await openArena(page);
  await page.locator('.over .btn').click();
  await page.clock.runFor(ms);
}

/**
 * Lets the time to collect run out, flies QueenB to the friend, and waits for the end
 */
async function toSwarmEnd(page: Page) {
  await fly(page, 81_000);
  const friend = await friendSpot(page);
  await page.mouse.click(friend.x, friend.y);
  await page.clock.runFor(8000);
  /* QueenB's new items, then her line at the end */
  const later = page.locator('.qbu button.b:not(.p)');
  await untilShown(page, later);
  await later.click();
  await expect(later).toBeHidden();
  await untilShown(page, page.locator('#end .qbe .qbb-say'));
  await page.clock.runFor(5000);
  await expect(page.locator('.confetti')).toHaveCount(0);
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

/** Writes the name, and the certificate is drawn */
async function writeCertificate(page: Page) {
  await page.locator('#cert .says-bubble p:not(:empty)').waitFor();
  await page.locator('#name').fill('Noa');
  await page.locator('#nameform button[type="submit"]').click();
  await page.locator('#cwrap.on').waitFor();
  await expect(page.locator('.confetti')).toHaveCount(0, { timeout: 10_000 });
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

/** Every stage of the Stranger unit done, so its certificate opens */
const finishUnit = async (player: TestPlayer) => {
  await player.update({ beeChosen: true });
  for (const stage of [1, 2, 3, 4]) await player.saveScore('stranger', stage, 40);
};

/** Opens QueenB's chat, once her bee is drawn: the bee is a button, and the field has the focus when it is open */
async function openChat(page: Page) {
  await page.locator('.bd .qb').waitFor();
  await page.locator('.bd').click();
  await page.locator('.bdp.on').waitFor();
  await expect(page.locator('.bdp input')).toBeFocused();
}

/** Asks her the first question offered, and waits for her answer: three bubbles (her welcome, the question and the answer) */
async function askFirstQuestion(page: Page) {
  await openChat(page);
  await page.locator('.bdp-c button').first().click();
  await expect(page.locator('.bdp-m .bm')).toHaveCount(3);
  await expect(page.locator('.typing')).toHaveCount(0);
}

/* A phone: the chat covers the screen, and in stages 2 to 4 her bee sits in the header */
const PHONE = { width: 390, height: 844 };

export const SCENARIOS: Scenario[] = [
  {
    name: 'map-first-visit',
    path: '/',
    setUp: () => Promise.resolve(),
    /* The map sends a new player to QueenB's welcome, at dressing her (the way to be spoken to is chosen already).
       Under load the screenshot could come before the focus */
    ready: (page) => page.locator('#welcome-say:focus'),
  },
  {
    name: 'map-new-player',
    path: '/',
    setUp: async (player) => {
      await player.update({ beeChosen: true });
    },
    ready: (page) => page.locator('.node.cur'),
  },
  {
    name: 'map-with-progress',
    path: '/',
    setUp: async (player) => {
      await withProgress(player);
      await player.update({ beeLook: { color: 'pink', head: 'crown' } });
    },
    ready: (page) => page.locator('.node.done').nth(1),
  },
  {
    name: 'closet-with-progress',
    path: '/closet',
    setUp: withProgress,
    ready: (page) => page.locator('.cell').first(),
  },
  {
    name: 'map-chat-open',
    path: '/',
    setUp: async (player) => {
      await player.update({ beeChosen: true });
    },
    act: openChat,
    ready: (page) => page.locator('.bdp.on'),
  },
  {
    name: 'map-chat-answer',
    path: '/',
    setUp: async (player) => {
      await player.update({ beeChosen: true });
    },
    act: askFirstQuestion,
    ready: (page) => page.locator('.bdp.on'),
  },
  {
    name: 'map-chat-open-phone',
    path: '/',
    setUp: async (player) => {
      await player.update({ beeChosen: true });
    },
    viewport: PHONE,
    act: openChat,
    ready: (page) => page.locator('.bdp.on'),
  },
  {
    name: 'closet-chat-open',
    path: '/closet',
    setUp: withProgress,
    act: openChat,
    ready: (page) => page.locator('.bdp.on'),
  },
  {
    name: 'stage-1-chat-open',
    ...STAGE_1,
    act: openChat,
    ready: (page) => page.locator('.bdp.on'),
  },
  {
    name: 'stage-4-bee-in-header-phone',
    ...STAGE_4,
    viewport: PHONE,
    ready: (page) => page.locator('.top .bd'),
  },
  {
    name: 'stage-4-chat-open-phone',
    ...STAGE_4,
    viewport: PHONE,
    act: openChat,
    ready: (page) => page.locator('.bdp.on'),
  },
  {
    name: 'create-unit-details',
    path: '/teacher/create-unit',
    ready: (page) => page.locator('#topic'),
  },
  {
    name: 'create-unit-details-filled',
    path: '/teacher/create-unit',
    /* A suggested topic, and another grade */
    act: async (page) => {
      await page.locator('.sugg button').nth(1).click();
      await page.locator('.seg button').nth(2).click();
    },
    ready: (page) => page.locator('#topic'),
  },
  {
    name: 'create-unit-review',
    path: '/teacher/create-unit',
    /* A ready-made unit is made in about four seconds, as the templates fill in; then the review opens */
    act: async (page) => {
      await page.locator('#topic').fill('בריונות ברשת');
      await page.locator('.form button[type="submit"]').click();
      await page.locator('.rhead').waitFor({ timeout: 15_000 });
      /* Both pages scroll to the top smoothly when the step changes: the screenshot waits for the scroll to end */
      await page.waitForFunction(() => window.scrollY === 0);
    },
    ready: (page) => page.locator('.rv').first(),
    slow: true,
  },
  { name: 'stage-1-generic-brief', ...STAGE_1_GENERIC, ready: (page) => page.locator('#brief .qbb svg') },
  {
    name: 'stage-1-generic-phone',
    ...STAGE_1_GENERIC,
    act: async (page) => {
      await page.locator('#brief .qbb svg').waitFor();
      await page.locator('#go').click();
    },
    ready: (page) => page.locator('.home .apps'),
  },
  { name: 'stage-1-feed-brief', ...STAGE_1_FEED, ready: (page) => page.locator('#brief .qbb svg') },
  {
    name: 'stage-1-feed-home',
    ...STAGE_1_FEED,
    act: (page) => startFeed(page, 'easy'),
    ready: (page) => page.locator('.home .apps'),
  },
  {
    name: 'stage-1-feed-lock',
    ...STAGE_1_FEED,
    act: (page) => startFeed(page, 'hard'),
    ready: (page) => page.locator('#pin'),
  },
  {
    name: 'stage-1-feed-pixo',
    ...STAGE_1_FEED,
    act: async (page) => {
      await startFeed(page, 'easy');
      await page.locator('[data-app="pixo"]').first().click();
    },
    ready: (page) => page.locator('#pi0 svg').first(),
  },
  {
    name: 'stage-1-feed-fix',
    ...STAGE_1_FEED,
    slow: true,
    act: toFixFeed,
    ready: (page) => page.locator('#acts'),
  },
  { name: 'stage-1-brief', ...STAGE_1, ready: (page) => page.locator('#brief .qbb svg') },
  {
    name: 'stage-1-home',
    ...STAGE_1,
    act: startCase,
    ready: (page) => page.locator('.home .apps'),
  },
  { name: 'stage-1-board', ...STAGE_1, act: fillBoard, ready: (page) => page.locator('#links .linked') },
  { name: 'stage-2-brief', ...STAGE_2, ready: (page) => page.locator('#brief .qbb svg') },
  {
    name: 'stage-2-map',
    ...STAGE_2,
    frames: true,
    slow: true,
    webgl: true,
    act: async (page) => {
      await openMap(page, 2000);
      await page.clock.runFor(500);
    },
    ready: (page) => page.locator('.mapbar'),
  },
  {
    name: 'stage-2-garden',
    ...STAGE_2,
    frames: true,
    slow: true,
    webgl: true,
    act: (page) => playKingdom(page, 0, 2500),
    ready: (page) => page.locator('#lensBtn'),
  },
  {
    name: 'stage-2-night',
    ...STAGE_2_LATER,
    frames: true,
    slow: true,
    webgl: true,
    act: (page) => playKingdom(page, 2, 2500),
    ready: (page) => page.locator('#lensBtn'),
  },
  {
    name: 'stage-2-boss',
    ...STAGE_2_LATER,
    frames: true,
    slow: true,
    webgl: true,
    act: (page) => playKingdom(page, 3, 2500),
    ready: (page) => page.locator('#bossbar'),
  },
  { name: 'stage-4-brief', ...STAGE_4, ready: (page) => page.locator('#brief .qbb svg') },
  {
    name: 'stage-4-dark',
    ...STAGE_4,
    act: async (page) => {
      await page.locator('#brief .qbb svg').waitFor();
      await page.locator('#themeBtn').click();
    },
    ready: (page) => page.locator('#brief .qbb svg'),
  },
  {
    name: 'stage-4-ready',
    ...STAGE_4,
    frames: true,
    act: async (page) => {
      await openArena(page);
      await page.clock.runFor(100);
    },
    ready: (page) => page.locator('.over .card'),
  },
  {
    name: 'stage-4-flight',
    ...STAGE_4,
    frames: true,
    act: async (page) => {
      await fly(page, 6000);
    },
    ready: (page) => page.locator('#arena'),
  },
  {
    name: 'stage-4-end',
    ...STAGE_4,
    frames: true,
    slow: true,
    act: toSwarmEnd,
    ready: (page) => page.locator('#end'),
  },
  {
    name: 'certificate',
    path: '/units/stranger/certificate',
    setUp: finishUnit,
    fixedChance: true,
    act: writeCertificate,
    ready: (page) => page.locator('#cv'),
  },
  {
    name: 'certificate-phone',
    path: '/units/stranger/certificate',
    setUp: finishUnit,
    viewport: PHONE,
    fixedChance: true,
    act: writeCertificate,
    ready: (page) => page.locator('#cv'),
  },
  {
    name: 'map-unit-finished',
    path: '/',
    setUp: finishUnit,
    ready: (page) => page.locator('.node.cur .disc svg').last(),
  },
  {
    name: 'map-unit-finished-phone',
    path: '/',
    setUp: finishUnit,
    viewport: PHONE,
    ready: (page) => page.locator('.node.cur .disc svg').last(),
  },
];

/** The same "random" numbers on every run, and Playwright's clock: running, or paused for a `frames` scenario */
export async function fixTimeAndChance(page: Page, { fixedChance, frames }: Scenario) {
  if (!fixedChance && !frames) return;
  if (frames) {
    await page.clock.install({ time: CLOCK_START });
    await page.clock.pauseAt(CLOCK_PAUSED);
  } else await page.clock.install();
  await page.addInitScript(() => {
    Math.random = () => 0.42;
  });
}

/** The languages each page is looked at in: Hebrew, and the test language, whose longer texts show what would break */
export const LANGS = ['he', 'en-XA'] as const;
