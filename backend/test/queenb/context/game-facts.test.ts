/**
 * The facts of the games QueenB is given: their words are those of the client's game (its content and its
 * interface texts), and they hold none of its answers
 */
import { readFileSync } from 'node:fs';
import { STAGES } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { beeKingdom as arKingdom } from '../../../../frontend/src/content/ar/bee-kingdom.ts';
import { beeKingdom as heKingdom } from '../../../../frontend/src/content/he/bee-kingdom.ts';
import { GameContextBuilder } from '../../../src/queenb/context/game-context-builder.ts';
import { gameFacts, termsIn, type GamePage } from '../../../src/queenb/context/games/game-facts.ts';
import { newUnit } from '../../fixtures/content.ts';
import { ME, setUpServices } from '../../fixtures/services.ts';

const LANGS = ['he', 'ar'] as const;
const PAGES: readonly GamePage[] = ['phone', 'kingdom', 'time-machine', 'swarm'];
const content = {
  he: heKingdom,
  ar: arKingdom,
};
/** The client's interface texts (frontend/src/i18n/locales) */
const ui = (lang: string) =>
  JSON.parse(
    readFileSync(new URL(`../../../../frontend/src/i18n/locales/${lang}.json`, import.meta.url), 'utf8'),
  ) as {
    phoneInvestigation: { board: Record<string, string> };
    beeKingdom: { lens: { name: string }; boss: { name: string }; brief: Record<string, string> };
    timeMachine: { mic: { stop: string }; parts: { back: string }; stopWords?: unknown };
    swarm: { game: { honey: string } };
  };
const allFacts = (lang: string) => PAGES.flatMap((page) => gameFacts(page, lang, { friend: 'X' })).join('\n');

test.each(LANGS)('the words of the phone investigation are those the game shows (%s)', (lang) => {
  const terms = termsIn(lang);
  const { board } = ui(lang).phoneInvestigation;
  expect(terms.phone.board).toBe(board.title?.replace(/ שלי$| الخاصة بي$/u, ''));
  expect([terms.phone.add, terms.phone.cardHint, terms.phone.check]).toEqual([
    board.add,
    board.hint,
    board.check,
  ]);
});

test.each(LANGS)('the words of the other games are those the game shows (%s)', (lang) => {
  const terms = termsIn(lang);
  const texts = ui(lang);
  expect(terms.kingdom.worlds).toEqual(content[lang].worlds.map(({ name }) => name));
  expect([terms.kingdom.lens, terms.kingdom.cloud, terms.kingdom.land, terms.kingdom.touch]).toEqual([
    texts.beeKingdom.lens.name,
    texts.beeKingdom.boss.name,
    texts.beeKingdom.brief.landTitle,
    texts.beeKingdom.brief.touchTitle,
  ]);
  expect([terms.timeMachine.stop, terms.timeMachine.send]).toEqual([
    texts.timeMachine.mic.stop,
    texts.timeMachine.parts.back,
  ]);
  expect(terms.timeMachine.stop).toContain(terms.timeMachine.shout);
  expect(terms.swarm.honey).toBe(texts.swarm.game.honey);
});

test.each(LANGS)(
  'the facts hold none of the answers: no link, explanation, red flag, action or code (%s)',
  (lang) => {
    const facts = allFacts(lang);
    const unit = newUnit();
    const secrets = [
      ...unit.s1.connections.flatMap(({ answer, wrong }) => [answer, ...wrong]),
      ...(unit.s2.messages ?? []).flatMap(({ text, why }) => [text, why]),
      ...unit.s4.helpful.map(({ text }) => text),
    ];
    for (const secret of secrets) expect(facts, secret).not.toContain(secret);
  },
);

test('each stage of a unit gets the facts of the page that plays it, in its language, and the map what each stage is', async () => {
  const { units, players, progress } = await setUpServices();
  const builder = new GameContextBuilder({ units, players, progress });
  const teacher = { playerId: ME, role: 'teacher' } as const;
  const { unit } = await units.create(teacher, newUnit('יחידה'));
  const place = (unitId: string, stage: 1 | 2 | 3 | 4) => ({ kind: 'stage', stage, unitId }) as const;
  const stranger = await builder.build(teacher, place('stranger', 1), 'ar');
  expect(stranger.stage?.facts.join(' ')).toContain(termsIn('ar').phone.board);
  const own = await builder.build(teacher, place(unit.id, 1), 'he');
  expect(own.stage?.facts.join(' ')).toContain(termsIn('he').phone.board);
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
  ['phone', 'Any 3 correct links solve the case', 'phone-investigation/case-board.ts', 'LINKS_TO_WIN = 3'],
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
