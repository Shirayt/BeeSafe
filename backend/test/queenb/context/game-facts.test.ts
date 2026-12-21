/**
 * The facts of the games QueenB is given: their words are those of the client's game (its content and its
 * interface texts), and they hold none of its answers
 */
import { readFileSync } from 'node:fs';
import { GAME_GUIDES, STAGES } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { beeKingdom as arKingdom } from '../../../../frontend/src/content/ar/bee-kingdom.ts';
import { phoneFeed as arFeed } from '../../../../frontend/src/content/ar/phone-feed.ts';
import { phoneInvestigation as arPhone } from '../../../../frontend/src/content/ar/phone-investigation.ts';
import { beeKingdom as heKingdom } from '../../../../frontend/src/content/he/bee-kingdom.ts';
import { phoneFeed as heFeed } from '../../../../frontend/src/content/he/phone-feed.ts';
import { phoneInvestigation as hePhone } from '../../../../frontend/src/content/he/phone-investigation.ts';
import { GameContextBuilder } from '../../../src/queenb/context/game-context-builder.ts';
import { gameFacts, termsIn, type GamePage } from '../../../src/queenb/context/games/game-facts.ts';
import { newUnit } from '../../fixtures/content.ts';
import { ME, setUpServices } from '../../fixtures/services.ts';

const LANGS = ['he', 'ar'] as const;
const PAGES: readonly GamePage[] = [
  'phone-rich',
  'phone-feed',
  'phone-template',
  'kingdom',
  'time-machine',
  'swarm',
];
const content = {
  he: { phone: hePhone, feed: heFeed, kingdom: heKingdom },
  ar: { phone: arPhone, feed: arFeed, kingdom: arKingdom },
};
/** The client's interface texts (frontend/src/i18n/locales) */
const ui = (lang: string) =>
  JSON.parse(
    readFileSync(new URL(`../../../../frontend/src/i18n/locales/${lang}.json`, import.meta.url), 'utf8'),
  ) as {
    phoneInvestigation: { board: Record<string, string> };
    phoneGeneric: { apps: Record<string, string>; board: { title: string } };
    beeKingdom: { lens: { name: string }; boss: { name: string }; brief: Record<string, string> };
    timeMachine: { mic: { stop: string }; controls: { sendToPast: string }; stopWords?: unknown };
    swarm: { game: { honey: string } };
  };
const allFacts = (lang: string) => PAGES.flatMap((page) => gameFacts(page, lang, { friend: 'X' })).join('\n');

test.each(LANGS)('the words of the phone investigation are those the game shows (%s)', (lang) => {
  const terms = termsIn(lang);
  const { phone, feed } = content[lang];
  const { board } = ui(lang).phoneInvestigation;
  expect(terms.rich.apps).toEqual(phone.apps.map(({ name }) => name));
  expect(phone.brief.title).toContain(terms.rich.owner);
  expect(phone.brief.messageFrom).toContain(terms.rich.requester);
  expect(phone.brief.message.join(' ')).toContain(terms.rich.owner);
  expect(terms.rich.board).toBe(board.title?.replace(/ שלי$| الخاصة بي$/u, ''));
  expect([terms.rich.add, terms.rich.guidingQuestion, terms.rich.cardHint, terms.rich.check]).toEqual([
    board.add,
    board.beeButton,
    board.hint,
    board.check,
  ]);
  expect(phone.apps.map(({ name }) => name)).toEqual(
    expect.arrayContaining([terms.rich.imageSearch, terms.rich.pixo]),
  );
  expect(terms.feed.apps).toEqual(feed.apps.map(({ name }) => name));
  expect(feed.brief.title).toContain(terms.feed.owner);
  expect(feed.brief.story.join(' ')).toContain(terms.feed.friend);
  expect(feed.fix.title).toBe(terms.feed.fix);
  expect(GAME_GUIDES[lang].games.evidence.feed.mission).toContain(terms.feed.behindTheScenes);
  const generic = ui(lang).phoneGeneric;
  expect(terms.template.apps).toEqual([generic.apps.chat, generic.apps.group, generic.apps.alerts]);
  expect(terms.template.board).toBe(generic.board.title);
});

test.each(LANGS)('the words of the other games are those the game shows (%s)', (lang) => {
  const terms = termsIn(lang);
  const texts = ui(lang);
  expect(terms.kingdom.worlds).toEqual(content[lang].kingdom.worlds.map(({ name }) => name));
  expect([terms.kingdom.lens, terms.kingdom.cloud, terms.kingdom.land, terms.kingdom.touch]).toEqual([
    texts.beeKingdom.lens.name,
    texts.beeKingdom.boss.name,
    texts.beeKingdom.brief.landTitle,
    texts.beeKingdom.brief.touchTitle,
  ]);
  expect([terms.timeMachine.stop, terms.timeMachine.send]).toEqual([
    texts.timeMachine.mic.stop,
    texts.timeMachine.controls.sendToPast,
  ]);
  expect(terms.timeMachine.stop).toContain(terms.timeMachine.shout);
  expect(terms.swarm.honey).toBe(texts.swarm.game.honey);
});

test.each(LANGS)(
  'the facts hold none of the answers: no link, explanation, red flag, action or code (%s)',
  (lang) => {
    const facts = allFacts(lang);
    const { phone, feed, kingdom } = content[lang];
    const secrets = [
      ...phone.pairs.flatMap(({ answer, wrong }) => [answer, ...wrong]),
      ...Object.values(phone.hints.byPair),
      ...kingdom.worlds.flatMap(({ messages }) => messages.flatMap(({ text, why }) => [text, why])),
      ...feed.actions.map(({ title }) => title),
      feed.lockScreen.code,
    ];
    for (const secret of secrets) expect(facts, secret).not.toContain(secret);
  },
);

test('each stage of a unit gets the facts of the page that plays it, in its language, and the map what each stage is', async () => {
  const { units, players, progress } = await setUpServices();
  const builder = new GameContextBuilder({ units, players, progress });
  const teacher = { playerId: ME, role: 'teacher' } as const;
  const { unit } = await units.create(ME, newUnit('יחידה'));
  const place = (unitId: string, stage: 1 | 2 | 3 | 4) => ({ kind: 'stage', stage, unitId }) as const;
  const rich = await builder.build(teacher, place('stranger', 1), 'ar');
  expect(rich.stage?.facts.join(' ')).toContain('ليان');
  expect(rich.stage?.facts.join(' ')).toContain('not the student');
  const feed = await builder.build(teacher, place('feed', 1), 'he');
  expect(feed.stage?.facts.join(' ')).toContain('נוי');
  const own = await builder.build(teacher, place(unit.id, 1), 'he');
  expect(own.stage?.facts.join(' ')).toContain('"צ\'אט"');
  expect(own.stage?.facts.join(' ')).not.toContain('נועה');
  for (const { n } of STAGES) {
    const { stage } = await builder.build(teacher, place(unit.id, n), 'he');
    expect(stage?.facts.length, `stage ${String(n)}`).toBeGreaterThan(3);
  }
  const swarm = await builder.build(teacher, place(unit.id, 4), 'he');
  expect(swarm.stage?.facts[0]).toContain(newUnit('יחידה').s4.friend);
  const map = await builder.build(teacher, { kind: 'map' }, 'he');
  expect(map.unit?.stages.map(({ about }) => about.length > 20)).toEqual([true, true, true, true]);
});

/* ===== The numbers and controls the facts give, against the game's own code ===== */

const source = (path: string) =>
  readFileSync(new URL(`../../../../frontend/src/pages/stage/${path}`, import.meta.url), 'utf8');
const factsOf = (page: GamePage) => gameFacts(page, 'he').join('\n');

test.each([
  /* [page, what the facts say, the file, what the code holds] */
  ['phone-rich', 'Any 3 links solve the case', 'phone-investigation/case-board.ts', 'LINKS_TO_WIN = 3'],
  ['phone-template', 'a wrong tap costs 5 XP', 'phone-generic/PhoneGenericPage.tsx', 'WRONG_XP = -5'],
  ['phone-feed', '6 in the easy level, 8 in the hard one', 'phone-feed/feed-case.ts', '{ easy: 6, hard: 8 }'],
  ['kingdom', 'hive opens after 7 decisions', 'bee-kingdom/kingdom-game.ts', 'HIVE_NEEDS = 7'],
  ['kingdom', 'Easy level: 3 hearts', 'bee-kingdom/worlds.ts', 'easy: { hearts: 3'],
  ['kingdom', 'Hard level: 2 hearts', 'bee-kingdom/worlds.ts', 'hard: { hearts: 2'],
  ['kingdom', 'the L key', 'bee-kingdom/KingdomArena.tsx', "event.code === 'KeyL'"],
  ['kingdom', 'sweeps across once when a world starts', 'bee-kingdom/truth-lens.ts', 'sweeps across'],
  [
    'kingdom',
    'follows the bee until moved',
    'bee-kingdom/truth-lens.ts',
    'until the player moves it, it follows QueenB',
  ],
  ['kingdom', 'names the signs it found', 'bee-kingdom/MessageBubble.tsx', 'scan.signs.map'],
  ['kingdom', 'who is really behind the account', 'bee-kingdom/MessageBubble.tsx', 'realSender'],
  ['swarm', '80 seconds', 'swarm/swarm-game.ts', 'seconds: 80'],
  ['swarm', '60 seconds', 'swarm/swarm-game.ts', 'seconds: 60'],
  ['swarm', 'P to pause', 'swarm/SwarmArena.tsx', "event.code === 'KeyP'"],
  ['time-machine', 'shown again, slower', 'time-machine/time-machine.ts', 'MISSED_DWELL_MS'],
  [
    'time-machine',
    'only lowers the stars a little',
    'time-machine/time-machine.ts',
    'PENALTY_PER_WRONG_STOP',
  ],
] as const)('%s: "%s" is what the game does', (page, said, file, code) => {
  expect(factsOf(page)).toContain(said);
  expect(source(file)).toContain(code);
});
