// The cutover to v5 changes the id of every card a student put on her case board. These tests are what says the
// boards she saved before still work after it: the cards, the links she found, the unfinished ones, and everything
// that is not a board. The boards are read by the game's own readBoard, against the real Hebrew and Arabic cases.
import { readFileSync } from 'node:fs';
import type { PhoneCase, StageState } from '@beesafe/shared';
import type { TFunction } from 'i18next';
import { describe, expect, test } from 'vitest';
import { phoneViewOf } from '../../../frontend/src/test/phone-cases.ts';
import { caseItems } from '../../../frontend/src/pages/stage/phone-investigation/case-items.ts';
import {
  isCaseSolved,
  LINKS_TO_WIN,
  readBoard,
} from '../../../frontend/src/pages/stage/phone-investigation/case-board.ts';
import {
  currentIdsOf,
  migrateBoardValue,
  migrateSavedBoards,
  type MigrationOptions,
  UnrecognisedRowError,
} from '../../scripts/migrate-saved-boards.ts';
import { REPO_ROOT, STRANGER_PATHS } from '../../scripts/convert-stranger-v5.ts';

const read = (path: string): unknown => JSON.parse(readFileSync(new URL(path, REPO_ROOT), 'utf8'));

const idMap = read(STRANGER_PATHS.savedBoardIds) as Record<string, string>;
const cases = { he: read(STRANGER_PATHS.he) as PhoneCase, ar: read(STRANGER_PATHS.ar) as PhoneCase };
const options: MigrationOptions = {
  unitId: 'stranger',
  idMap,
  currentIds: currentIdsOf(cases.he.items),
};

/** The old ids, in the order the game numbers them, and each one's connection partner as the old game had it */
const OLD = Object.keys(idMap);
const old = (v5: string): string => {
  const found = OLD.find((id) => idMap[id] === v5);
  if (!found) throw new Error(`No old id for ${v5}`);
  return found;
};
/** The six links of the case, with the ids a board saved before v5 would have written */
const oldLinks = cases.he.connections.map(({ a, b }) => ({ a: old(a), b: old(b) }));

const board = (cards: unknown[], links: unknown[] = []) => ({ version: 1, cards, links });

/* The ids of the items do not depend on any text, so the texts here are their keys */
const keyAsText = ((key: string) => key) as unknown as TFunction;

/** What the game makes of a saved value, in a language */
function played(lang: 'he' | 'ar', value: unknown) {
  const view = phoneViewOf('stranger', lang);
  return readBoard(value, caseItems(view, keyAsText), view.pairs);
}

describe('the ids', () => {
  test('all 18 collectible items have an old id, and each maps to a different clue', () => {
    const clues = cases.he.items.filter(({ clue }) => clue === true).map(({ id }) => id);
    expect(OLD).toHaveLength(18);
    expect([...Object.values(idMap)].sort()).toEqual([...clues].sort());
  });

  test('a clue has the same id in Hebrew and in Arabic, so changing language keeps the board', () => {
    expect(currentIdsOf(cases.ar.items)).toEqual(currentIdsOf(cases.he.items));
    expect(cases.ar.connections.map(({ id, a, b }) => [id, a, b])).toEqual(
      cases.he.connections.map(({ id, a, b }) => [id, a, b]),
    );
  });
});

describe('a board saved before v5', () => {
  test('with all 18 cards: every card has its new id, in the order it was added', () => {
    const moved = migrateBoardValue(board(OLD), options);
    expect(moved.outcome).toBe('migrated');
    expect(moved.renamed).toBe(18);
    expect((moved.value as { cards: string[] }).cards).toEqual(OLD.map((id) => idMap[id]));
  });

  test.each(['he', 'ar'] as const)('solved, with every link: still solved in %s', (lang) => {
    const saved = board(OLD, oldLinks);
    const { value } = migrateBoardValue(saved, options);
    const result = played(lang, value);
    expect(result.cards).toHaveLength(18);
    expect(result.links).toHaveLength(oldLinks.length);
    expect(isCaseSolved(result.links)).toBe(true);
    /* Before the move the game, reading the old ids, would have found nothing */
    expect(played(lang, saved).cards).toEqual([]);
  });

  test.each(['he', 'ar'] as const)('partly done: the cards and the one link she found, in %s', (lang) => {
    const [first] = oldLinks;
    if (!first) throw new Error('no link');
    const saved = board([first.a, first.b, old('mail-1')], [first]);
    const result = played(lang, migrateBoardValue(saved, options).value);
    expect(result.cards).toEqual([idMap[first.a], idMap[first.b], 'mail-1']);
    expect(result.links).toHaveLength(1);
    expect(isCaseSolved(result.links)).toBe(false);
    expect(result.links.length).toBeLessThan(LINKS_TO_WIN);
  });

  test('unfinished: cards with no link stay cards with no link', () => {
    const saved = board([OLD[0], OLD[1]]);
    expect(played('he', migrateBoardValue(saved, options).value)).toEqual({
      cards: [idMap[OLD[0] ?? ''], idMap[OLD[1] ?? '']],
      links: [],
    });
  });

  test('empty stays empty', () => {
    const moved = migrateBoardValue(board([]), options);
    expect(moved.outcome).toBe('unchanged');
    expect(moved.value).toEqual(board([]));
  });

  test('the Hebrew and the Arabic game read the same board the same way', () => {
    const { value } = migrateBoardValue(board(OLD, oldLinks), options);
    expect(played('ar', value)).toEqual(played('he', value));
  });
});

describe('running it again, or on a board that is already v5', () => {
  test('changes nothing', () => {
    const once = migrateBoardValue(board(OLD, oldLinks), options);
    const twice = migrateBoardValue(once.value, options);
    expect(twice.outcome).toBe('unchanged');
    expect(twice.value).toEqual(once.value);
  });

  test('a board with old and new ids together is moved to new ones, once each', () => {
    const moved = migrateBoardValue(board([OLD[0], idMap[OLD[0] ?? ''], OLD[1]]), options);
    expect((moved.value as { cards: string[] }).cards).toEqual([idMap[OLD[0] ?? ''], idMap[OLD[1] ?? '']]);
  });
});

describe('what cannot be moved is reported, and nothing is invented', () => {
  test('a card with no mapping is dropped and named; the rest is kept', () => {
    const moved = migrateBoardValue(board([OLD[0], 'msgs/dani/9/9', 17]), options);
    expect((moved.value as { cards: string[] }).cards).toEqual([idMap[OLD[0] ?? '']]);
    expect(moved.droppedCards).toEqual(['msgs/dani/9/9', '17']);
  });

  test('a link with an end that cannot be moved is dropped and counted', () => {
    const [first] = oldLinks;
    if (!first) throw new Error('no link');
    const moved = migrateBoardValue(
      board([first.a, first.b], [first, { a: first.a, b: 'nowhere' }, 'junk', { a: 1 }]),
      options,
    );
    expect((moved.value as { links: unknown[] }).links).toHaveLength(1);
    expect(moved.droppedLinks).toBe(3);
  });

  test('a link written the other way round is the same link, once', () => {
    const [first] = oldLinks;
    if (!first) throw new Error('no link');
    const moved = migrateBoardValue(board([first.a, first.b], [first, { a: first.b, b: first.a }]), options);
    expect((moved.value as { links: unknown[] }).links).toHaveLength(1);
  });
});

describe('a board that is not a board', () => {
  test.each([
    ['null', null],
    ['a text', 'cards'],
    ['a number', 3],
    ['a list', []],
    ['another version', { version: 2, cards: OLD, links: [] }],
    ['no version', { cards: OLD, links: [] }],
    ['cards that are not a list', { version: 1, cards: 'x', links: [] }],
    ['links that are not a list', { version: 1, cards: [], links: {} }],
  ])('%s is left as it is, and reported', (_name, value) => {
    const moved = migrateBoardValue(value, options);
    expect(moved.outcome).toBe('unreadable');
    expect(moved.value).toBe(value);
  });

  test('the old game and the new game treat it the same: an empty board', () => {
    expect(played('he', 'cards')).toEqual({ cards: [], links: [] });
  });
});

describe('a whole database', () => {
  const row = (playerId: string, unitId: string, key: StageState['key'], value: unknown): StageState =>
    ({ playerId, unitId, key, value, updatedAt: '2026-12-19T10:00:00.000Z' }) as StageState;

  const data = {
    format: 3,
    players: [{ id: 'p1', bee: 'chosen', wardrobe: ['crown'] }],
    stageScores: [
      { playerId: 'p1', unitId: 'stranger', stage: 1, bestXp: 260 },
      { playerId: 'p1', unitId: 'stranger', stage: 2, bestXp: 120 },
    ],
    stageState: [
      row('p1', 'stranger', 'case', board(OLD, oldLinks)),
      row('p1', 'stranger', 'worlds', { opened: ['garden', 'city'], hearts: 2 }),
      row('p2', 'stranger', 'case', board([OLD[0]])),
      row('p3', 'stranger', 'case', 'broken'),
      row('p4', 'stranger', 'case', board([OLD[0], 'old/gone'])),
      row('p1', 'bully', 'case', board(OLD, oldLinks)),
    ],
  };
  const before = structuredClone(data);
  const { data: after, report } = migrateSavedBoards(data, options);

  test('does not change its input', () => {
    expect(data).toEqual(before);
  });

  test('moves the boards of the unit, and only those', () => {
    const cardsOf = (index: number) => (after.stageState[index]?.value as { cards: string[] }).cards;
    expect(cardsOf(0)).toEqual(OLD.map((id) => idMap[id]));
    expect(cardsOf(2)).toEqual([idMap[OLD[0] ?? '']]);
    /* The same board, of another unit, is another unit's: it is not Noa's ids */
    expect(after.stageState[5]).toBe(data.stageState[5]);
  });

  test('keeps XP, the worlds of the Bee Kingdom, the player and the wardrobe exactly as they were', () => {
    expect(after.stageScores).toBe(data.stageScores);
    expect(after.players).toBe(data.players);
    expect(after.stageState[1]).toBe(data.stageState[1]);
    expect(after.format).toBe(3);
  });

  test('keeps the rows in their order', () => {
    expect(after.stageState.map(({ playerId, unitId, key }) => [playerId, unitId, key])).toEqual(
      data.stageState.map(({ playerId, unitId, key }) => [playerId, unitId, key]),
    );
  });

  test('reports each board, and names the ones a person must look at', () => {
    expect(report.boards.map(({ playerId, outcome }) => [playerId, outcome])).toEqual([
      ['p1', 'migrated'],
      ['p2', 'migrated'],
      ['p3', 'unreadable'],
      ['p4', 'migrated'],
    ]);
    expect(report.needsReview).toEqual(['p3', 'p4']);
    expect(report.boards[3]?.droppedCards).toEqual(['old/gone']);
  });

  test('a second run changes nothing and has nothing to review but what it could not read', () => {
    const again = migrateSavedBoards(after, options);
    expect(again.data).toEqual(after);
    expect(again.report.boards.filter(({ outcome }) => outcome === 'migrated')).toEqual([]);
  });
});

test('never throws, whatever a board holds', () => {
  const junk: unknown[] = [undefined, null, 0, 'x', true, [], {}, [null], { a: 1 }, { version: 1 }];
  for (const value of junk)
    for (const cards of junk)
      expect(() => migrateBoardValue({ version: 1, cards, links: value }, options)).not.toThrow();
});

describe('rows as Supabase exports the table', () => {
  /* public.stage_state: player_id, unit_id, key, value (jsonb), updated_at */
  const exported = (playerId: string, unitId: string, key: string, value: unknown) => ({
    player_id: playerId,
    unit_id: unitId,
    key,
    value,
    updated_at: '2026-12-19T10:00:00+00:00',
  });
  const rows = [
    exported('8b0e6f0e-0000-4000-8000-000000000001', 'stranger', 'case', board(OLD, oldLinks)),
    exported('8b0e6f0e-0000-4000-8000-000000000001', 'stranger', 'worlds', { opened: ['garden'] }),
    exported('8b0e6f0e-0000-4000-8000-000000000002', 'stranger', 'case', board([OLD[0], 'old/gone'])),
    exported('8b0e6f0e-0000-4000-8000-000000000001', 'bully', 'case', board(OLD)),
  ];

  test('a list of rows, as exported: the boards are moved, and the rows keep their own field names', () => {
    const { data, report } = migrateSavedBoards(rows, options);
    expect(report.boards).toHaveLength(2);
    expect(report.boards[0]).toMatchObject({
      playerId: '8b0e6f0e-0000-4000-8000-000000000001',
      outcome: 'migrated',
    });
    expect(data[0]).toMatchObject({ player_id: '8b0e6f0e-0000-4000-8000-000000000001', unit_id: 'stranger' });
    expect(data[0]).not.toHaveProperty('playerId');
    expect((data[0]?.value as { cards: string[] }).cards).toEqual(OLD.map((id) => idMap[id]));
    expect(data[1]).toBe(rows[1]);
    expect(data[3]).toBe(rows[3]);
    expect(report.needsReview).toEqual(['8b0e6f0e-0000-4000-8000-000000000002']);
  });

  test('an object holding the rows as stage_state', () => {
    const { data, report } = migrateSavedBoards(
      { stage_state: rows, stage_scores: [{ best_xp: 90 }] },
      options,
    );
    expect(report.boards).toHaveLength(2);
    expect(data.stage_scores).toEqual([{ best_xp: 90 }]);
    expect(data.stage_state).toHaveLength(4);
  });

  test('the boards are found, not skipped: every snake_case board of the unit is in the report', () => {
    const all = Array.from({ length: 5 }, (_, n) =>
      exported(`p${String(n)}`, 'stranger', 'case', board([OLD[n]])),
    );
    expect(migrateSavedBoards(all, options).report.boards.map(({ outcome }) => outcome)).toEqual(
      Array(5).fill('migrated'),
    );
  });

  test('a row that cannot be told what it is stops the migration, and so does data with no rows', () => {
    expect(() => migrateSavedBoards([{ unit: 'stranger', key: 'case', value: board(OLD) }], options)).toThrow(
      UnrecognisedRowError,
    );
    expect(() => migrateSavedBoards([null], options)).toThrow(UnrecognisedRowError);
    expect(() => migrateSavedBoards({ players: [] }, options)).toThrow(UnrecognisedRowError);
    expect(() => migrateSavedBoards({ stageState: [], stage_state: [] }, options)).toThrow(
      UnrecognisedRowError,
    );
  });
});
