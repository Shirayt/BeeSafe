/**
 * OFFLINE: the saved case boards of the units the conversion replaces (docs/phone-catalog.md, section 20, B6 and B7).
 * Used by convert-units-v5.ts, in the same plan and the same transaction as the documents, never on its own.
 *
 * A saved board (stage_state, key 'case') holds the IDs of its cards. Version 5 renamed some of them, so each board is
 * moved with `migrateBoardValue` (migrate-saved-boards.ts): through the unit's map of old IDs to new ones, against the
 * clue IDs of the unit's version 5 document. For each board:
 * - nothing lost: it is written with its new IDs, or left as it is when it already has them.
 * - a card or link lost, or a board that cannot be read: the plan stops, and the board stays exactly as it is, until a
 *   person records a decision for it: `keep` leaves it unconverted, `reset` deletes that one board so the student starts
 *   it again. Never one without the other being written down, and never a card made up.
 *
 * Boards are compared as content (keys in any order), because jsonb keeps no key order, and by revision (updated_at, to
 * the microsecond): every save moves it, so a save of the same content, or a board changed and changed back, is still a
 * change. The conversion writes its boards with the timestamp of its transaction, the same one as its documents, so the
 * revert can tell a board is exactly what the conversion left.
 */
import type { ReadyUnitV5 } from '../src/content/ready-content-v5.ts';
import { json, type Db } from '../src/repositories/postgres/db.ts';
import { migrateBoardValue } from './migrate-saved-boards.ts';

export const BOARD_KEY = 'case';

/** What a person decided for a board that cannot be moved whole */
export type BoardDecision = 'keep' | 'reset';
/** By "unit/player" */
export type BoardDecisions = Readonly<Record<string, BoardDecision>>;

export type BoardAction = 'convert' | 'done' | 'keep' | 'reset';

export interface PlannedBoard {
  unitId: string;
  playerId: string;
  action: BoardAction;
  /** md5 of the current value, as jsonb text */
  fingerprint: string;
  /** Its revision when the plan was made: updated_at, to the microsecond */
  updatedAt: string;
  renamed: number;
  droppedCards: number;
  droppedLinks: number;
  unreadable: boolean;
}

/** One board the apply changes, whole, to put back: what it was, and what the apply wrote (null when it deleted it) */
export interface BoardImage {
  unitId: string;
  playerId: string;
  value: unknown;
  /** To the microsecond */
  updatedAt: string;
  written: unknown;
}

export interface CurrentBoard {
  unitId: string;
  playerId: string;
  value: unknown;
  fingerprint: string;
  updatedAt: string;
}

/** The documents the boards are moved to, and each unit's map of old card IDs to new ones */
export interface BoardRules {
  units: ReadyUnitV5[];
  idMaps: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

export const boardKey = (unitId: string, playerId: string): string => `${unitId}/${playerId}`;

const SELECT = `select player_id::text as "playerId", unit_id as "unitId", value, md5(value::text) as fingerprint,
         to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "updatedAt"
  from stage_state
  where key = '${BOARD_KEY}' and unit_id = any($1::text[])
  order by unit_id, player_id`;

export async function readBoards(db: Db, unitIds: string[], lock: boolean): Promise<CurrentBoard[]> {
  return db.query<CurrentBoard>(lock ? `${SELECT} for update` : SELECT, [unitIds]);
}

/** The IDs a card may have in a unit: its clues */
export function clueIdsOf(unit: ReadyUnitV5): Set<string> {
  return new Set(unit.s1.items.filter((item) => item.clue === true).map((item) => item.id));
}

/** A value as text with its keys sorted, so two values with the same content compare equal */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object')
    return `{${Object.keys(value)
      .sort()
      .map((name) => `${JSON.stringify(name)}:${canonical((value as Record<string, unknown>)[name])}`)
      .join(',')}}`;
  return JSON.stringify(value);
}

const DECISIONS: readonly string[] = ['keep', 'reset'];

/** Each board's action and, for those to convert, the value to write; and every reason to stop */
export function assessBoards(
  boards: CurrentBoard[],
  rules: BoardRules,
  decisions: BoardDecisions,
): { planned: PlannedBoard[]; values: Map<string, unknown>; problems: string[] } {
  const problems: string[] = [];
  const planned: PlannedBoard[] = [];
  const values = new Map<string, unknown>();
  const units = new Map(rules.units.map((unit) => [unit.id, unit]));
  for (const [name, decision] of Object.entries(decisions)) {
    if (!DECISIONS.includes(decision))
      problems.push(`The decision for ${name} is ${JSON.stringify(decision)}: it must be "keep" or "reset"`);
    if (!boards.some((board) => boardKey(board.unitId, board.playerId) === name))
      problems.push(`A decision is recorded for ${name}, which has no saved board`);
  }
  for (const board of boards) {
    const unit = units.get(board.unitId);
    if (!unit) continue;
    const name = boardKey(board.unitId, board.playerId);
    const moved = migrateBoardValue(board.value, {
      unitId: board.unitId,
      idMap: rules.idMaps[board.unitId] ?? {},
      currentIds: clueIdsOf(unit),
    });
    const unreadable = moved.outcome === 'unreadable';
    const lossy = unreadable || moved.droppedCards.length > 0 || moved.droppedLinks > 0;
    let action: BoardAction;
    if (lossy) {
      const decision = Object.hasOwn(decisions, name) ? decisions[name] : undefined;
      if (decision === 'keep' || decision === 'reset') action = decision;
      else {
        problems.push(
          unreadable
            ? `The board ${name} cannot be read: record "keep" or "reset" for it`
            : `The board ${name} would lose ${String(moved.droppedCards.length)} of its cards and ${String(moved.droppedLinks)} links: record "keep" or "reset" for it`,
        );
        continue;
      }
    } else if (canonical(moved.value) === canonical(board.value)) action = 'done';
    else {
      action = 'convert';
      values.set(name, moved.value);
    }
    planned.push({
      unitId: board.unitId,
      playerId: board.playerId,
      action,
      fingerprint: board.fingerprint,
      updatedAt: board.updatedAt,
      renamed: moved.renamed,
      droppedCards: moved.droppedCards.length,
      droppedLinks: moved.droppedLinks,
      unreadable,
    });
  }
  return { planned, values, problems };
}

/** The before-images of the boards the plan changes */
export function boardImages(
  boards: CurrentBoard[],
  planned: PlannedBoard[],
  values: Map<string, unknown>,
): BoardImage[] {
  return planned
    .filter(({ action }) => action === 'convert' || action === 'reset')
    .map((each) => {
      const name = boardKey(each.unitId, each.playerId);
      const board = boards.find((row) => boardKey(row.unitId, row.playerId) === name);
      if (!board) throw new Error(`No board ${name}`);
      return {
        unitId: each.unitId,
        playerId: each.playerId,
        value: board.value,
        updatedAt: board.updatedAt,
        written: each.action === 'convert' ? (values.get(name) ?? null) : null,
      };
    });
}

/** Inside the apply's transaction: checks the boards are as planned, writes and deletes, and checks the result */
export async function applyBoards(
  tx: Db,
  rules: BoardRules,
  planned: PlannedBoard[],
  decisions: BoardDecisions,
  fail: (message: string) => Error,
): Promise<{ converted: number; reset: number }> {
  const unitIds = rules.units.map(({ id }) => id);
  const current = await readBoards(tx, unitIds, true);
  const now = assessBoards(current, rules, decisions);
  if (now.problems.length) throw fail(`The saved boards have changed:\n${now.problems.join('\n')}`);
  const expected = new Map(planned.map((each) => [boardKey(each.unitId, each.playerId), each]));
  if (now.planned.length !== planned.length)
    throw fail('The database has a different number of saved boards than the plan');
  for (const each of now.planned) {
    const before = expected.get(boardKey(each.unitId, each.playerId));
    if (
      before?.fingerprint !== each.fingerprint ||
      before.updatedAt !== each.updatedAt ||
      before.action !== each.action
    )
      throw fail(`The board ${boardKey(each.unitId, each.playerId)} changed since the plan was made`);
  }
  let converted = 0;
  let reset = 0;
  for (const each of now.planned) {
    const name = boardKey(each.unitId, each.playerId);
    if (each.action === 'convert') {
      const changed = await tx.query(
        `update stage_state set value = $4::text::jsonb, updated_at = now()
         where player_id = $1::uuid and unit_id = $2 and key = '${BOARD_KEY}' and md5(value::text) = $3
           and updated_at = $5::text::timestamptz
         returning unit_id`,
        [each.playerId, each.unitId, each.fingerprint, json(now.values.get(name)), each.updatedAt],
      );
      if (changed.length !== 1) throw fail(`The board ${name} was not written`);
      converted += 1;
    } else if (each.action === 'reset') {
      const deleted = await tx.query(
        `delete from stage_state
         where player_id = $1::uuid and unit_id = $2 and key = '${BOARD_KEY}' and md5(value::text) = $3
           and updated_at = $4::text::timestamptz
         returning unit_id`,
        [each.playerId, each.unitId, each.fingerprint, each.updatedAt],
      );
      if (deleted.length !== 1) throw fail(`The board ${name} was not reset`);
      reset += 1;
    }
  }
  const after = await readBoards(tx, unitIds, false);
  for (const each of now.planned) {
    const name = boardKey(each.unitId, each.playerId);
    const row = after.find((board) => boardKey(board.unitId, board.playerId) === name);
    const ok =
      each.action === 'reset'
        ? row === undefined
        : each.action === 'convert'
          ? row !== undefined && canonical(row.value) === canonical(now.values.get(name))
          : row?.fingerprint === each.fingerprint && row.updatedAt === each.updatedAt;
    if (!ok) throw fail(`After writing, the board ${name} is not as planned: rolled back`);
  }
  return { converted, reset };
}

/**
 * Inside the revert's transaction: puts the boards back, only where each is still what the apply left: the content it
 * wrote, with `writtenAt`, the timestamp of the conversion's transaction. A deleted board must still be absent
 */
export async function revertBoards(
  tx: Db,
  unitIds: string[],
  images: BoardImage[],
  writtenAt: string | undefined,
  fail: (message: string) => Error,
): Promise<number> {
  const current = await readBoards(tx, unitIds, true);
  for (const image of images) {
    const name = boardKey(image.unitId, image.playerId);
    const row = current.find((board) => boardKey(board.unitId, board.playerId) === name);
    const untouched =
      image.written === null
        ? row === undefined
        : row !== undefined &&
          row.updatedAt === writtenAt &&
          canonical(row.value) === canonical(image.written);
    if (!untouched) throw fail(`The board ${name} is no longer what the conversion left`);
  }
  for (const image of images) {
    const name = boardKey(image.unitId, image.playerId);
    const restored =
      image.written === null
        ? await tx.query(
            `insert into stage_state (player_id, unit_id, key, value, updated_at)
             values ($1::uuid, $2, '${BOARD_KEY}', $3::text::jsonb, $4::text::timestamptz)
             returning unit_id`,
            [image.playerId, image.unitId, json(image.value), image.updatedAt],
          )
        : await tx.query(
            `update stage_state set value = $3::text::jsonb, updated_at = $4::text::timestamptz
             where player_id = $1::uuid and unit_id = $2 and key = '${BOARD_KEY}' and updated_at = $5::text::timestamptz
             returning unit_id`,
            [image.playerId, image.unitId, json(image.value), image.updatedAt, writtenAt],
          );
    if (restored.length !== 1) throw fail(`The board ${name} was not restored`);
  }
  return images.length;
}
