/**
 * OFFLINE, at the cutover to template v5 (docs/phone-catalog.md, step 4). Not part of the running server: nothing in
 * src/ imports it, and nothing runs it by itself.
 *
 * A student's case board (stage_state, key 'case') holds the ids of the cards on it. Before v5 an id was made from the
 * card's place in Noa's story ('msgs/dani/2/1'); in v5 it is the item's own id ('school-msg').
 * `frontend/src/content/stranger-v5/saved-board-ids.json` says which became which. This rewrites the boards, and only
 * the boards:
 * - only rows with key 'case', of the unit given. XP (stage_scores), the worlds of the Bee Kingdom (key 'worlds'),
 *   players, their wardrobe and every other unit are copied as they are.
 * - a card or link that can be mapped is kept, in its order. One that cannot is dropped and reported, for a person to
 *   look at: the migration never invents an id.
 * - a board that is not a readable board is left exactly as it is, and reported.
 * - running it again changes nothing: an id that is already a v5 id stays.
 *
 * Progress is saved by unit and not by language, and a clue has the same id in Hebrew and in Arabic, so changing
 * language needs no migration.
 *
 * Usage: node backend/scripts/migrate-saved-boards.ts <data.json> <out.json> [report.json] [unit-id]
 *   <data.json> is a LocalData file, an export of the stage_state table as a list of rows (Supabase: player_id,
 *   unit_id, key, value), or an object holding that list as "stageState" or "stage_state".
 */
import { pathToFileURL } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { isRecord, type JsonValue } from '@beesafe/shared';

/** The version of the saved board the game reads (frontend/src/pages/stage/phone-investigation/case-board.ts) */
const BOARD_VERSION = 1;
const BOARD_KEY = 'case';

export interface MigrationOptions {
  /** The unit whose boards are moved */
  unitId: string;
  /** Old card id -> v5 item id */
  idMap: Readonly<Record<string, string>>;
  /** Every id a card may have now: the clues of the case */
  currentIds: ReadonlySet<string>;
}

export type BoardOutcome = 'migrated' | 'unchanged' | 'unreadable';

export interface BoardReport {
  playerId: string;
  outcome: BoardOutcome;
  /** Cards that were given their v5 id */
  renamed: number;
  /** Cards that were dropped, as they were written, because no v5 item is known for them */
  droppedCards: string[];
  /** Links dropped because an end of them was dropped */
  droppedLinks: number;
}

export interface MigrationReport {
  unitId: string;
  boards: BoardReport[];
  /** The boards that need a person: something was dropped, or the board could not be read */
  needsReview: string[];
}

interface Moved {
  value: JsonValue;
  outcome: BoardOutcome;
  renamed: number;
  droppedCards: string[];
  droppedLinks: number;
}

/** One saved board, moved. The input is not changed */
export function migrateBoardValue(value: unknown, options: MigrationOptions): Moved {
  const unreadable = (): Moved => ({
    value: value as JsonValue,
    outcome: 'unreadable',
    renamed: 0,
    droppedCards: [],
    droppedLinks: 0,
  });
  if (!isRecord(value) || value.version !== BOARD_VERSION) return unreadable();
  if (!Array.isArray(value.cards) || !Array.isArray(value.links)) return unreadable();

  const { idMap, currentIds } = options;
  /* A card is known by its v5 id already, by an old id, or not at all */
  const newId = (id: unknown): string | undefined =>
    typeof id !== 'string'
      ? undefined
      : currentIds.has(id)
        ? id
        : Object.hasOwn(idMap, id)
          ? idMap[id]
          : undefined;

  let renamed = 0;
  const droppedCards: string[] = [];
  const cards: string[] = [];
  for (const card of value.cards) {
    const id = newId(card);
    if (id === undefined) {
      droppedCards.push(typeof card === 'string' ? card : JSON.stringify(card));
      continue;
    }
    if (id !== card) renamed += 1;
    if (!cards.includes(id)) cards.push(id);
  }

  let droppedLinks = 0;
  const links: { a: string; b: string }[] = [];
  for (const link of value.links) {
    const a = isRecord(link) ? newId(link.a) : undefined;
    const b = isRecord(link) ? newId(link.b) : undefined;
    if (a === undefined || b === undefined) {
      droppedLinks += 1;
      continue;
    }
    /* Two old ids can become one id, and a link is the same link in either order */
    if (!links.some((each) => (each.a === a && each.b === b) || (each.a === b && each.b === a)))
      links.push({ a, b });
  }

  const moved: JsonValue = { version: BOARD_VERSION, cards, links };
  const same = JSON.stringify(moved) === JSON.stringify({ ...value });
  return {
    value: same ? (value as JsonValue) : moved,
    outcome: same && droppedCards.length === 0 && droppedLinks === 0 ? 'unchanged' : 'migrated',
    renamed,
    droppedCards,
    droppedLinks,
  };
}

/** A row of stage_state that has no player, unit or key to tell what it is: it is never guessed at, never skipped */
export class UnrecognisedRowError extends Error {
  override name = 'UnrecognisedRowError';
}

type Row = Record<string, unknown>;

/**
 * A stage_state row is read by its fields as the app names them (playerId, unitId: the local files and the tests) or
 * as Supabase exports the table (player_id, unit_id). Either way the row is written back as it came
 */
function identify(row: unknown, index: number): { playerId: string; unitId: string; key: string; row: Row } {
  if (typeof row !== 'object' || row === null || Array.isArray(row))
    throw new UnrecognisedRowError(`Row ${String(index)} of stage_state is not a row`);
  const own = row as Row;
  const playerId = own.playerId ?? own.player_id;
  const unitId = own.unitId ?? own.unit_id;
  if (typeof playerId !== 'string' || typeof unitId !== 'string' || typeof own.key !== 'string')
    throw new UnrecognisedRowError(
      `Row ${String(index)} of stage_state has no player_id, unit_id or key, so it cannot be told from a board`,
    );
  return { playerId, unitId, key: own.key, row: own };
}

function migrateRows(
  rows: readonly unknown[],
  options: MigrationOptions,
): { rows: unknown[]; report: MigrationReport } {
  const boards: BoardReport[] = [];
  const moved = rows.map((raw, index) => {
    const { playerId, unitId, key, row } = identify(raw, index);
    if (unitId !== options.unitId || key !== BOARD_KEY) return raw;
    const result = migrateBoardValue(row.value, options);
    boards.push({
      playerId,
      outcome: result.outcome,
      renamed: result.renamed,
      droppedCards: result.droppedCards,
      droppedLinks: result.droppedLinks,
    });
    return result.outcome === 'migrated' ? { ...row, value: result.value } : raw;
  });
  const needsReview = boards
    .filter(
      ({ outcome, droppedCards, droppedLinks }) =>
        outcome === 'unreadable' || droppedCards.length > 0 || droppedLinks > 0,
    )
    .map(({ playerId }) => playerId);
  return { rows: moved, report: { unitId: options.unitId, boards, needsReview } };
}

/**
 * The stage_state rows with their boards moved. Every other row, the order of all of them, and everything else in
 * the data (XP, players, units) are as they were. `data` is a list of rows (an export of the table), or an object
 * with the list as `stageState` (the local files) or `stage_state`
 */
export function migrateSavedBoards<Data extends object>(
  data: Data,
  options: MigrationOptions,
): { data: Data; report: MigrationReport } {
  if (Array.isArray(data)) {
    const { rows, report } = migrateRows(data, options);
    return { data: rows as unknown as Data, report };
  }
  const found = (['stageState', 'stage_state'] as const).filter(
    (name) => name in data && Array.isArray((data as Row)[name]),
  );
  const [name] = found;
  if (found.length !== 1 || name === undefined)
    throw new UnrecognisedRowError(
      'The data has no single list of stage_state rows (stageState or stage_state)',
    );
  const { rows, report } = migrateRows((data as Record<string, unknown[]>)[name] ?? [], options);
  return { data: { ...data, [name]: rows }, report };
}

/** The ids as the case files have them, for the command line and for the tests */
export function currentIdsOf(items: readonly { id: string; clue?: boolean }[]): Set<string> {
  return new Set(items.filter(({ clue }) => clue === true).map(({ id }) => id));
}

function main(args: string[]): void {
  const [input, output, reportPath, unitId = 'stranger'] = args;
  if (!input || !output) {
    console.error(
      'Usage: node backend/scripts/migrate-saved-boards.ts <data.json> <out.json> [report.json] [unit-id]',
    );
    process.exitCode = 1;
    return;
  }
  const root = new URL('../../', import.meta.url);
  const idMap = JSON.parse(
    readFileSync(new URL('frontend/src/content/stranger-v5/saved-board-ids.json', root), 'utf8'),
  ) as Record<string, string>;
  const hebrew = JSON.parse(
    readFileSync(new URL('backend/content/he/phone-cases/stranger.json', root), 'utf8'),
  ) as {
    items: { id: string; clue?: boolean }[];
  };
  const data = JSON.parse(readFileSync(input, 'utf8')) as object;
  const { data: migrated, report } = migrateSavedBoards(data, {
    unitId,
    idMap,
    currentIds: currentIdsOf(hebrew.items),
  });
  writeFileSync(output, `${JSON.stringify(migrated, null, 2)}\n`);
  if (reportPath) writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(
    `${String(report.boards.length)} boards, ${String(report.needsReview.length)} for review. Wrote ${output}`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
