// Each ported page against the same page of the old site (legacy/), with the same player on both sides: saved in
// the old site's localStorage, and through the API for the new app. In Hebrew and in the test language, whose
// longer texts show what breaks when a translation is longer. Deleted with legacy/ in phase 8, when the ported
// pages' screenshots become the baseline of ordinary screenshot tests.
import { devices, expect, test, type Page } from '@playwright/test';
import { expectSameAsLegacy, LEGACY_URL, screenshot } from '../support/compare.ts';
import { newPlayer, type TestPlayer } from '../support/player.ts';
import { openMap, playWorld } from '../support/kingdom.ts';
import { friendSpot, untilShown } from '../support/swarm.ts';

interface Scenario {
  name: string;
  /** The page in the new app and in legacy/ */
  path: string;
  legacyPath: string;
  /** What the old site keeps in localStorage */
  legacyStorage: Record<string, unknown>;
  /** The same, through the API; a page that needs no player has none */
  setUp?: (player: TestPlayer) => Promise<void>;
  /** Something on the page that says it is ready */
  ready: (page: Page) => ReturnType<Page['locator']>;
  /** What the player does before the screenshot, the same on both pages */
  act?: (page: Page) => Promise<void>;
  /** The same "random" numbers on both pages (a shuffle, QueenB's line), and Playwright's clock instead of time */
  fixedChance?: boolean;
  /**
   * A canvas drawn on every frame (stages 2 and 4): chance fixed, and each page in its own browser context with a clock
   * paused at the same time, so both draw the same frames when a test moves the clock
   */
  frames?: true;
  /** A long act (a whole stage, on both pages): three times Playwright's usual time limit */
  slow?: true;
  /** A 3D scene drawn with WebGL (stage 2): tagged, so it runs one at a time, and not on GitHub (playwright.config.ts) */
  webgl?: true;
  /**
   * The player thanks or saves in the educator feed, which changes what every player sees: tagged, so it runs after
   * the pages that read the feed and one at a time (playwright.config.ts), and it takes its reactions back
   */
  feedReacts?: true;
  /** A screen of another size than the desktop's (a phone), the same on both pages */
  viewport?: { width: number; height: number };
  /** What to undo through the API after the comparison */
  tearDown?: (player: TestPlayer) => Promise<void>;
}

const PROGRESS = { stranger: { 1: 40, 2: 25 } };
const withProgress = async (player: TestPlayer) => {
  await player.update({ beeChosen: true });
  await player.saveScore('stranger', 1, 40);
  await player.saveScore('stranger', 2, 25);
};

/* The educator feed with its sample posts and nothing done in it. A player who has made no unit has no posts of her own */
const EDUCATOR_FEED = {
  path: '/teacher/feed',
  legacyPath: '/pages/teacher/educator-feed.html',
  legacyStorage: {} as Record<string, unknown>,
};

/* The before and after bars of the feed are drawn on the frame after the posts, and a screenshot taken before that has no bars */
/* The dialogs cover the part of the page that is on screen, and a full-page screenshot is taken from wherever the page
   was scrolled to by the click that opened them, which varies by a few pixels: so both pages start from the top */
async function scrollToTop(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

async function barsDrawn(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    [...document.querySelectorAll<HTMLElement>('.gain i')].every((bar) => bar.style.width !== ''),
  );
}

/* The teacher dashboard: a sample class, so there is nothing to set up on either side */
const DASHBOARD = {
  path: '/teacher/dashboard',
  legacyPath: '/pages/teacher/dashboard.html',
  legacyStorage: {} as Record<string, unknown>,
};

/* The bars of the dashboard (the funnel, the signs, the activity) start at 0 and grow on the frame after the page
   shows; a screenshot taken before has none. Two frames, and the screenshot then stops the growing */
async function barsGrown(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            done();
          });
        });
      }),
  );
}

/* Stage 1 of a unit in the template, with QueenB chosen */
const STAGE_1_GENERIC = {
  path: '/units/bully/stages/1',
  legacyPath: '/pages/student/stage-1-generic.html',
  legacyStorage: { sqBee: { done: true }, sq: { cur: 'bully' } },
  setUp: async (player: TestPlayer) => {
    await player.update({ beeChosen: true, currentUnitId: 'bully' });
  },
};

/* Stage 1 of the unit "feed", which has a page of its own */
const STAGE_1_FEED = {
  path: '/units/feed/stages/1',
  legacyPath: '/pages/student/stage-1-feed.html',
  legacyStorage: { sqBee: { done: true }, sq: { cur: 'feed' } },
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
const STAGE_1 = {
  path: '/units/stranger/stages/1',
  legacyPath: '/pages/student/stage-1.html',
  legacyStorage: { sqBee: { done: true } },
  setUp: async (player: TestPlayer) => {
    await player.update({ beeChosen: true });
  },
};

/** Starts the investigation of stage 1 in `level`, once QueenB is drawn */
async function startCase(page: Page, level: 'easy' | 'hard') {
  await page.locator('#brief .qbb svg').waitFor();
  await page.locator(`[data-mode="${level}"]`).click();
  await page.locator('#startBtn').click();
}

/** Opens an app of Noa's phone from the home screen, and in it the thread, profile, photo or note `arg` */
async function openApp(page: Page, app: string, arg?: string) {
  await page.locator('#homeBtn').click();
  await page.locator(`.apps [data-go="${app}"]`).click();
  if (arg) await page.locator(`#view [data-go="${app}"][data-arg="${arg}"]`).click();
}

/** Puts items of several kinds on the board, links two of them, and goes back to the top. The old page's
    data-collect is not an item ID, so items are found by their place on their screen */
async function fillBoard(page: Page) {
  const add = page.locator('#view .add-btn');
  await startCase(page, 'easy');
  /* Noa's public profile photo */
  await openApp(page, 'pixo');
  await add.first().click();
  /* Dani's gift in the game */
  await openApp(page, 'game');
  await add.nth(2).click();
  await openApp(page, 'gallery', '8');
  await page.locator('.meta .add-btn').click();
  /* The diary entry about Dani knowing Noa's school */
  await openApp(page, 'notes', 'diary');
  await add.nth(2).click();
  await page.locator('#witnessBtn').click();
  await page.locator('[data-question="1"]').click();
  await page.locator('.witness-answer [data-collect]').click();
  await page.locator('#witnessPanel [data-close]').click();
  const cards = page.locator('#cards .evidence');
  await cards.nth(0).locator('[data-connect]').click();
  await cards.nth(3).locator('[data-connect]').click();
  /* The explanations are shuffled, and in the test language their text is not known here: each is tried */
  const options = page.locator('.link-option input');
  for (let option = 0; (await page.locator('#links .linked').count()) === 0; option++) {
    await options.nth(option).check();
    await page.locator('#linkEditor [type="submit"]').click();
  }
  await expect(page.locator('#links .linked')).toHaveCount(1);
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

/* Stage 2 of the rich unit: a player who has finished one world, and one who has finished three */
const STAGE_2 = {
  path: '/units/stranger/stages/2',
  legacyPath: '/pages/student/stage-2.html',
  legacyStorage: { sqBee: { done: true }, sqWorlds: { stranger: 1 } },
  setUp: async (player: TestPlayer) => {
    await player.update({ beeChosen: true });
    await player.saveStageState('stranger', 'worlds', 1);
  },
};
const STAGE_2_LATER = {
  ...STAGE_2,
  legacyStorage: { sqBee: { done: true }, sqWorlds: { stranger: 3 } },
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

/* Stage 4 of the rich unit */
const STAGE_4 = {
  path: '/units/stranger/stages/4',
  legacyPath: '/pages/student/stage-4.html',
  legacyStorage: { sqBee: { done: true } },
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

/* Stage 5 of the rich unit */
const STAGE_5 = {
  path: '/units/stranger/stages/5',
  legacyPath: '/pages/student/stage-5.html',
  legacyStorage: { sqBee: { done: true } },
  setUp: async (player: TestPlayer) => {
    await player.update({ beeChosen: true });
  },
};

/** Deals the cards of stage 5 in the challenging level (no peek), once QueenB is drawn */
async function dealHard(page: Page) {
  await page.locator('#brief .qbb svg').waitFor();
  await page.locator('[data-mode="hard"]').click();
  await page.locator('#go').click();
}

/** Lets the time run out, goes on without the clock, finds every pair and writes the certificate */
async function toCertificate(page: Page) {
  await dealHard(page);
  await page.clock.fastForward('01:20');
  await page.locator('#cont').click();
  for (let pair = 0; pair < 8; pair++) {
    await page
      .locator(`.mc[data-id="${String(pair)}"]`)
      .first()
      .click();
    await page.locator(`.mc[data-id="${String(pair)}"]:not(.up)`).click();
    await expect(page.locator(`.mc.got[data-id="${String(pair)}"]`)).toHaveCount(2);
  }
  /* QueenB's new items, then her line at the end */
  const later = page.locator('.qbu button.b:not(.p)');
  await later.click();
  await expect(later).toBeHidden();
  await page.locator('#cert .qbe .qbb-say').waitFor();
  await page.locator('#name').fill('Noa');
  await page.locator('#nameform button[type="submit"]').click();
  await page.locator('#cwrap.on').waitFor();
  await expect(page.locator('.confetti')).toHaveCount(0, { timeout: 10_000 });
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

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

const SCENARIOS: Scenario[] = [
  {
    name: 'map-first-visit',
    path: '/',
    legacyPath: '/index.html',
    legacyStorage: {},
    setUp: () => Promise.resolve(),
    /* The old page focuses its button 100 ms after it shows; under load the screenshot could come first */
    ready: (page) => page.locator('#obNext:focus'),
  },
  {
    name: 'map-new-player',
    path: '/',
    legacyPath: '/index.html',
    legacyStorage: { sqBee: { done: true } },
    setUp: async (player) => {
      await player.update({ beeChosen: true });
    },
    ready: (page) => page.locator('.node.cur'),
  },
  {
    name: 'map-with-progress',
    path: '/',
    legacyPath: '/index.html',
    legacyStorage: { sqBee: { done: true, color: 'pink', head: 'crown' }, sq: { prog: PROGRESS } },
    setUp: async (player) => {
      await withProgress(player);
      await player.update({ beeLook: { color: 'pink', head: 'crown' } });
    },
    ready: (page) => page.locator('.node.done').nth(1),
  },
  {
    name: 'closet-with-progress',
    path: '/closet',
    legacyPath: '/pages/student/closet.html',
    legacyStorage: { sqBee: { done: true }, sq: { prog: PROGRESS } },
    setUp: withProgress,
    ready: (page) => page.locator('.cell').first(),
  },
  {
    name: 'map-chat-open',
    path: '/',
    legacyPath: '/index.html',
    legacyStorage: { sqBee: { done: true } },
    setUp: async (player) => {
      await player.update({ beeChosen: true });
    },
    act: openChat,
    ready: (page) => page.locator('.bdp.on'),
  },
  {
    name: 'map-chat-answer',
    path: '/',
    legacyPath: '/index.html',
    legacyStorage: { sqBee: { done: true } },
    setUp: async (player) => {
      await player.update({ beeChosen: true });
    },
    act: askFirstQuestion,
    ready: (page) => page.locator('.bdp.on'),
  },
  {
    name: 'map-chat-open-phone',
    path: '/',
    legacyPath: '/index.html',
    legacyStorage: { sqBee: { done: true } },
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
    legacyPath: '/pages/student/closet.html',
    legacyStorage: { sqBee: { done: true }, sq: { prog: PROGRESS } },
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
    legacyPath: '/pages/teacher/create-unit.html',
    legacyStorage: {},
    ready: (page) => page.locator('#topic'),
  },
  {
    name: 'create-unit-details-filled',
    path: '/teacher/create-unit',
    legacyPath: '/pages/teacher/create-unit.html',
    legacyStorage: {},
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
    legacyPath: '/pages/teacher/create-unit.html',
    legacyStorage: {},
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
  {
    name: 'educator-feed',
    ...EDUCATOR_FEED,
    act: barsDrawn,
    ready: (page) => page.locator('#p1 .gain'),
  },
  {
    name: 'educator-feed-filtered',
    ...EDUCATOR_FEED,
    /* The first sign (after "all") and the units: the buttons are found by their place, as their text is in the
       page's language */
    act: async (page) => {
      await page.locator('#chips .chip').nth(1).click();
      await page.locator('#kinds .chip').nth(1).click();
      await expect(page.locator('#posts .post')).toHaveCount(2);
      await barsDrawn(page);
    },
    ready: (page) => page.locator('#chips .chip[aria-pressed="true"]').nth(0),
  },
  {
    name: 'educator-feed-empty',
    ...EDUCATOR_FEED,
    act: async (page) => {
      await page.locator('#q').fill('zzz');
      await expect(page.locator('#posts .post')).toHaveCount(0);
    },
    ready: (page) => page.locator('#posts .empty'),
  },
  {
    name: 'educator-feed-assign',
    ...EDUCATOR_FEED,
    /* The due date is chosen, as the old page's own is a fixed date and the new one's is two weeks from today */
    act: async (page) => {
      await page.locator('#p1 .sbtn').click();
      await scrollToTop(page);
      await page.locator('#maDue').fill('2026-12-27');
      /* The old page moves the focus into the dialog after a moment, and the new one at once: the focus is put on the
         first field again, so both end the same */
      await page.locator('#maCls').focus();
      await barsDrawn(page);
    },
    ready: (page) => page.locator('#mAssign.on #maGo'),
  },
  {
    name: 'educator-feed-share',
    ...EDUCATOR_FEED,
    act: async (page) => {
      await page.locator('#share').click();
      await scrollToTop(page);
    },
    ready: (page) => page.locator('#mShare.on #msGo'),
  },
  {
    name: 'educator-feed-reacted',
    ...EDUCATOR_FEED,
    legacyStorage: { sqFeed: { thx: { p1: true }, save: { p3: true }, mine: [] } },
    setUp: async (player) => {
      await player.react('p1', 'thanks', true);
      await player.react('p3', 'save', true);
    },
    tearDown: async (player) => {
      await player.react('p1', 'thanks', false);
      await player.react('p3', 'save', false);
    },
    feedReacts: true,
    act: barsDrawn,
    ready: (page) => page.locator('#p1 .ty[aria-pressed="true"]'),
  },
  {
    name: 'dashboard',
    ...DASHBOARD,
    act: barsGrown,
    ready: (page) => page.locator('#rows tr').first(),
  },
  {
    name: 'dashboard-filtered',
    ...DASHBOARD,
    /* The stuck students (the second chip), sorted by name, with one selected: the bar of the selected shows */
    act: async (page) => {
      await page.locator('#filters .chip').nth(1).click();
      await page.locator('[data-sort="name"]').click();
      await page.locator('#rows .ck').first().check();
      await scrollToTop(page);
      await barsGrown(page);
    },
    ready: (page) => page.locator('#bulk.on'),
  },
  {
    name: 'dashboard-drawer',
    ...DASHBOARD,
    act: async (page) => {
      await page.locator('#rows [data-open="0"]').click();
      await expect(page.locator('#dx')).toBeFocused();
      await scrollToTop(page);
      await barsGrown(page);
    },
    ready: (page) => page.locator('#drawer.on .tl'),
  },
  {
    name: 'dashboard-cheer',
    ...DASHBOARD,
    act: async (page) => {
      await page.locator('#rows [data-cheer="0"]').click();
      await expect(page.locator('#msg')).toBeFocused();
      await scrollToTop(page);
      await barsGrown(page);
    },
    ready: (page) => page.locator('#modal.on #msend'),
  },
  {
    name: 'dashboard-lesson',
    ...DASHBOARD,
    /* The lesson on the weakest sign: after it is prepared, with its parts */
    act: async (page) => {
      await page.locator('#signs .mini').first().click();
      await page.locator('#lbody .take').waitFor({ timeout: 10_000 });
      await expect(page.locator('#lclose')).toBeFocused();
      /* The old page's focus on "close" scrolls the lesson down to its buttons once it is there; the new one has the
         focus there already, and the lesson stays at its title. Both start from the top */
      await page.locator('#lesson .card').evaluate((card) => {
        card.scrollTop = 0;
      });
      await scrollToTop(page);
      await barsGrown(page);
    },
    ready: (page) => page.locator('#lesson.on #lbody .board'),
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
    act: (page) => startCase(page, 'easy'),
    ready: (page) => page.locator('.home .apps'),
  },
  {
    name: 'stage-1-lock',
    ...STAGE_1,
    act: (page) => startCase(page, 'hard'),
    ready: (page) => page.locator('#pin'),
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
  { name: 'stage-5-brief', ...STAGE_5, ready: (page) => page.locator('#brief .qbb svg') },
  { name: 'stage-5-board', ...STAGE_5, act: dealHard, ready: (page) => page.locator('#grid .mc').last() },
  {
    name: 'stage-5-certificate',
    ...STAGE_5,
    fixedChance: true,
    slow: true,
    act: toCertificate,
    ready: (page) => page.locator('#cv'),
  },
];

/** The same "random" numbers on both pages, and Playwright's clock: running, or paused for a `frames` scenario */
async function fixTimeAndChance(page: Page, { fixedChance, frames }: Scenario) {
  if (!fixedChance && !frames) return;
  if (frames) {
    await page.clock.install({ time: CLOCK_START });
    await page.clock.pauseAt(CLOCK_PAUSED);
  } else await page.clock.install();
  await page.addInitScript(() => {
    Math.random = () => 0.42;
  });
}

for (const lang of ['he', 'en-XA'] as const) {
  for (const scenario of SCENARIOS) {
    const tag = [
      ...(scenario.webgl ? ['@webgl-compare'] : []),
      ...(scenario.feedReacts ? ['@feed-reacts'] : []),
    ];
    test(
      `${scenario.name} (${lang}) looks as on the old site`,
      { tag },
      async ({ browser, page, request }, testInfo) => {
        test.slow(scenario.slow === true);
        const query = lang === 'he' ? '' : `?lang=${lang}`;

        /* The old site first, so the new app's visit is counted the same day. A `frames` scenario opens it in a
         context of its own, as playwright.config.ts sets up the test's page */
        const legacyPage = scenario.frames
          ? await browser.newPage({ ...devices['Desktop Chrome'], locale: 'he-IL' })
          : page;
        await fixTimeAndChance(legacyPage, scenario);
        if (scenario.viewport) await legacyPage.setViewportSize(scenario.viewport);
        await legacyPage.addInitScript((storage) => {
          for (const [key, value] of Object.entries(storage))
            localStorage.setItem(key, JSON.stringify(value));
        }, scenario.legacyStorage);
        await legacyPage.goto(`${LEGACY_URL}${scenario.legacyPath}${query}`);
        await scenario.act?.(legacyPage);
        await expect(scenario.ready(legacyPage)).toBeVisible();
        const legacy = await screenshot(legacyPage);
        if (scenario.frames) {
          await legacyPage.close();
          await fixTimeAndChance(page, scenario);
        }
        if (scenario.viewport) await page.setViewportSize(scenario.viewport);

        const player = await newPlayer(page, request);
        try {
          await scenario.setUp?.(player);
          await page.goto(`${scenario.path}${query}`);
          await scenario.act?.(page);
          await expect(scenario.ready(page)).toBeVisible();
          const ported = await screenshot(page);

          await expectSameAsLegacy(testInfo, `${scenario.name}-${lang}`, ported, legacy);
        } finally {
          await scenario.tearDown?.(player);
        }
      },
    );
  }
}

/* Every screen of Noa's phone that has items, as [app, what is open in it], in the order they are visited. Dani's
   profile comes before the image search, which offers his photo only after it was seen */
const CASE_SCREENS: readonly (readonly [string, string?])[] = [
  ['msgs'],
  ...['dani', 'talia', 'mom', 'class', 'yoav'].map((thread) => ['msgs', thread] as const),
  ['game'],
  ['pixo'],
  ['pixo', 'talia'],
  ['pixo', 'dani'],
  ['instagram'],
  ['calendar'],
  ['mail'],
  ['calls'],
  ['gallery'],
  ...Array.from({ length: 12 }, (_, photo) => ['gallery', String(photo)] as const),
  ['notes'],
  ...['diary', 'hw', 'shop'].map((note) => ['notes', note] as const),
  ['web'],
  ['time'],
  ['notif'],
  ['settings'],
];
const WITNESS_QUESTIONS = [4, 3, 3];

/** Adds every item of the screen shown to the board, in one go: in the page, since they are many */
async function collectAll(page: Page) {
  const add = page.locator('#view .add-btn:enabled');
  await add.evaluateAll((buttons) => {
    for (const button of buttons) if (button instanceof HTMLButtonElement) button.click();
  });
  await expect(add).toHaveCount(0);
}

/** Puts every item of every screen, every search result and every witness's answer on the board, and reads it */
async function everyCard(page: Page) {
  await startCase(page, 'easy');
  for (const [app, arg] of CASE_SCREENS) {
    await openApp(page, app, arg);
    await collectAll(page);
  }
  await openApp(page, 'instagram');
  await page.locator('#view [data-go="stories"]').click();
  await collectAll(page);
  await openApp(page, 'search');
  /* Dani's photo has two results, Noa's sunset one */
  for (const [photo, results] of [
    ['dani', 2],
    ['sunset', 1],
  ] as const) {
    await page.locator(`[data-scan="${photo}"]`).first().click();
    await expect(page.locator('#scanResults .tile')).toHaveCount(results);
    await collectAll(page);
  }
  await page.locator('#witnessBtn').click();
  for (const [witness, questions] of WITNESS_QUESTIONS.entries()) {
    await page.locator(`[data-witness="${String(witness)}"]`).click();
    for (let question = 0; question < questions; question++) {
      await page.locator(`[data-question="${String(question)}"]`).click();
      await page.locator('.witness-answer [data-collect]').click();
    }
  }
  return page.locator('#cards .evidence').evaluateAll((cards) =>
    cards.map((card) => {
      const picture = card.querySelector('svg, img');
      return {
        source: card.querySelector('small')?.textContent,
        text: card.querySelector('p')?.textContent,
        picture: picture instanceof HTMLImageElement ? picture.alt : (picture?.tagName ?? ''),
      };
    }),
  );
}

test('every item of stage 1 for the unit "stranger" makes the same card as on the old site', async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  await page.goto(`${LEGACY_URL}${STAGE_1.legacyPath}`);
  const legacy = await everyCard(page);

  const player = await newPlayer(page, request);
  await STAGE_1.setUp(player);
  await page.goto(STAGE_1.path);
  const ported = await everyCard(page);

  expect(ported.length).toBeGreaterThan(100);
  expect(ported).toEqual(legacy);
});
