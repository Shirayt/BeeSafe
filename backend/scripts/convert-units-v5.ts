/**
 * OFFLINE, at the cutover to template v5 (docs/phone-catalog.md, section 20, B5). Not part of the running server:
 * nothing in src/ imports it, and nothing runs it by itself.
 *
 * Replaces the ready-made units' version 4 translations with the reviewed version 5 documents in
 * backend/content/<language>/v5-units/, in place: the same rows of unit_translations, matched by unit ID and language.
 * In the same plan and transaction, the saved case boards of those units move to the new card IDs (convert-boards-v5.ts,
 * section 20 B6 and B7). A board that would lose a card, or cannot be read, stops the plan until a decision for it is
 * recorded (`keep` or `reset`) in a decisions file. The `units` rows, every other unit, XP, the other saved state,
 * assignments and the feed are not touched.
 *
 * Three steps, each its own command:
 * - plan: read only. Checks every row the documents replace, and writes the plan (what will change, with a fingerprint
 *   of each current row) and the before-images (each current row whole, to restore it). Stops on anything unexpected:
 *   a missing or extra translation, a unit that is not ready-made and approved, a row that is already version 5 with
 *   other content, or a mix of converted and unconverted rows.
 * - apply: in one transaction on one connection, locks the rows, checks each still has the fingerprint of the plan,
 *   writes the documents, and checks the result before it commits. A row that changed since the plan stops it all.
 *   Run on rows that already hold the documents, it changes nothing.
 * - revert: in one transaction, puts the before-images back, only where a row still holds exactly the document the
 *   apply wrote. A row someone changed since stops it all.
 *
 * Fingerprints are md5 of the row's jsonb as text, and documents are compared as jsonb, both by Postgres: jsonb keeps
 * no key order, so comparing JSON text from two places would not be reliable.
 *
 * Usage (from backend/, with DATABASE_URL in the environment or backend/.env):
 *   node --env-file-if-exists=.env scripts/convert-units-v5.ts plan <out-dir> [--decisions <decisions.json>]
 *   node --env-file-if-exists=.env scripts/convert-units-v5.ts apply <out-dir>/plan.json --target <project ref>
 *   node --env-file-if-exists=.env scripts/convert-units-v5.ts revert <out-dir>/before.json --target <project ref>
 * `--target` must name the database of DATABASE_URL (on Supabase its project ref, otherwise its host), so a write
 * never goes to a database by accident. Keep <out-dir> outside
 * Git: the before-images are the live content and the students' boards. <decisions.json> is an object by "unit/player":
 * { "stranger/<player id>": "reset" }. Without it, no board may lose anything.
 */
import { pathToFileURL } from 'node:url';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadReadyContent, type ReadyContent } from '../src/content/ready-content.ts';
import { loadReadyContentV5, type ReadyUnitV5 } from '../src/content/ready-content-v5.ts';
import {
  applyBoards,
  assessBoards,
  boardImages,
  readBoards,
  revertBoards,
  type BoardDecisions,
  type BoardImage,
  type PlannedBoard,
} from './convert-boards-v5.ts';
import {
  json,
  postgresDb,
  postgresTransactionalDb,
  type Db,
  type TransactionalDb,
} from '../src/repositories/postgres/db.ts';

export type RowAction = 'convert' | 'done';

export interface PlannedRow {
  unitId: string;
  lang: string;
  action: RowAction;
  templateVersion: number;
  /** md5 of the current content, as jsonb text */
  fingerprint: string;
  /** Its revision when the plan was made: updated_at, to the microsecond */
  updatedAt: string;
}

export interface ConversionPlan {
  /** The host of the database the plan was made on */
  target: string;
  madeAt: string;
  rows: PlannedRow[];
  boards: PlannedBoard[];
  /** The decisions the plan was made with: the apply uses these, and no others */
  decisions: BoardDecisions;
  /** Why the plan cannot be applied. Empty when it can */
  problems: string[];
}

/** One current row, whole, to put back */
export interface BeforeImage {
  unitId: string;
  lang: string;
  templateVersion: number;
  status: string;
  /** To the microsecond, as Postgres keeps it */
  updatedAt: string;
  content: unknown;
}

export interface Snapshot {
  target: string;
  takenAt: string;
  rows: BeforeImage[];
  boards: BoardImage[];
}

interface CurrentRow {
  unitId: string;
  lang: string;
  source: string;
  unitStatus: string;
  originalLang: string;
  translationStatus: string;
  templateVersion: number;
  fingerprint: string;
  isTarget: boolean;
  /** Whether it holds exactly the reviewed version 4 document: what the live server's content sync writes */
  isBaseline: boolean;
  updatedAt: string;
  content: unknown;
}

/** The documents to write: the originals and their translations, as the content files give them, and each unit's map of
    old card IDs to new ones for its saved boards */
export interface Targets {
  units: ReadyUnitV5[];
  translations: ReadyUnitV5[];
  idMaps: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** The reviewed version 4 documents by "unit/lang" (v4Baseline): only a row that holds exactly one is converted */
  baseline: Readonly<Record<string, unknown>>;
}

/**
 * The version 4 documents of `content` by "unit/lang", as the live server's content sync writes them
 * (sync-ready-content.ts): load the content as production does, without the units still being built
 */
export const v4Baseline = ({ units, unitTranslations }: ReadyContent): Record<string, unknown> =>
  Object.fromEntries([...units, ...unitTranslations].map(({ unit }) => [`${unit.id}/${unit.lang}`, unit]));

const all = ({ units, translations }: Targets): ReadyUnitV5[] => [...units, ...translations];
const key = (unitId: string, lang: string): string => `${unitId}/${lang}`;

/* Every current translation of the target units, with what the plan and the checks need. $1 the unit IDs, $2 the
   documents as one JSON object by "unit/lang", so each row is compared with its own document in Postgres */
const CURRENT = `select u.id as "unitId", t.lang, u.source, u.status as "unitStatus", u.original_lang as "originalLang",
         t.status as "translationStatus", t.template_version as "templateVersion",
         md5(t.content::text) as fingerprint,
         coalesce(t.content = ($2::text::jsonb -> (u.id || '/' || t.lang)), false) as "isTarget",
         coalesce(t.content = ($3::text::jsonb -> (u.id || '/' || t.lang)), false) as "isBaseline",
         to_char(t.updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "updatedAt",
         t.content
  from units u
  join unit_translations t on t.unit_id = u.id
  where u.id = any($1::text[])
  order by u.id, t.lang`;

const documentsByKey = (targets: Targets): string =>
  json(Object.fromEntries(all(targets).map((unit) => [key(unit.id, unit.lang), unit])));

async function readCurrent(db: Db, targets: Targets, lock: boolean): Promise<CurrentRow[]> {
  return db.query<CurrentRow>(lock ? `${CURRENT} for update of t` : CURRENT, [
    targets.units.map(({ id }) => id),
    documentsByKey(targets),
    json(targets.baseline),
  ]);
}

/** What the current rows mean for the conversion: each row's action, and every reason to stop */
function assess(rows: CurrentRow[], targets: Targets): { planned: PlannedRow[]; problems: string[] } {
  const problems: string[] = [];
  const planned: PlannedRow[] = [];
  const wanted = new Map(all(targets).map((unit) => [key(unit.id, unit.lang), unit]));
  const originals = new Map(targets.units.map((unit) => [unit.id, unit.lang]));
  for (const unitId of originals.keys())
    if (!rows.some((row) => row.unitId === unitId))
      problems.push(`The unit "${unitId}" is not in the database`);
  for (const row of rows) {
    const name = key(row.unitId, row.lang);
    if (!wanted.has(name)) {
      problems.push(`The translation ${name} is in the database but has no version 5 document`);
      continue;
    }
    if (row.source !== 'ready')
      problems.push(`The unit "${row.unitId}" is not ready-made (source ${row.source})`);
    if (row.unitStatus !== 'approved' || row.translationStatus !== 'approved')
      problems.push(`The translation ${name} is not approved`);
    if (row.originalLang !== originals.get(row.unitId))
      problems.push(
        `The unit "${row.unitId}" is written in "${row.originalLang}" in the database, but its version 5 original is in "${String(originals.get(row.unitId))}"`,
      );
    let action: RowAction;
    if (row.isTarget && row.templateVersion === 5) action = 'done';
    else if (row.templateVersion === 5) {
      problems.push(
        `The translation ${name} is already version 5, with content other than the reviewed document`,
      );
      continue;
    } else if (row.templateVersion !== 4) {
      problems.push(`The translation ${name} is version ${String(row.templateVersion)}, not 4`);
      continue;
    } else if (!row.isBaseline) {
      /* Drift already there when the plan is made: the row is not what the reviewed files say, so converting it would
         overwrite something nobody reviewed. Either it was changed in the database, or the live server runs other files */
      problems.push(
        `The translation ${name} is not the reviewed version 4 document of backend/content: compare them before converting`,
      );
      continue;
    } else action = 'convert';
    planned.push({
      unitId: row.unitId,
      lang: row.lang,
      action,
      templateVersion: row.templateVersion,
      fingerprint: row.fingerprint,
      updatedAt: row.updatedAt,
    });
  }
  for (const name of wanted.keys())
    if (!rows.some((row) => key(row.unitId, row.lang) === name))
      problems.push(`The translation ${name} has a version 5 document but is not in the database`);
  const actions = new Set(planned.map(({ action }) => action));
  if (actions.size > 1)
    problems.push('Some translations are converted and others are not: a person must look first');
  return { planned, problems };
}

/** Read only: the plan, and the before-images of every row and board it would change */
export async function planConversion(
  db: Db,
  targets: Targets,
  target: string,
  decisions: BoardDecisions = {},
  now: () => Date = () => new Date(),
): Promise<{ plan: ConversionPlan; before: Snapshot }> {
  const rows = await readCurrent(db, targets, false);
  const { planned, problems } = assess(rows, targets);
  const boards = await readBoards(
    db,
    targets.units.map(({ id }) => id),
    false,
  );
  const assessed = assessBoards(boards, targets, decisions);
  problems.push(...assessed.problems, ...crossCheck(planned, assessed.planned));
  const madeAt = now().toISOString();
  return {
    plan: { target, madeAt, rows: planned, boards: assessed.planned, decisions, problems },
    before: {
      target,
      takenAt: madeAt,
      rows: rows
        .filter((row) =>
          planned.some(
            (each) => each.action === 'convert' && key(each.unitId, each.lang) === key(row.unitId, row.lang),
          ),
        )
        .map(({ unitId, lang, templateVersion, translationStatus, updatedAt, content }) => ({
          unitId,
          lang,
          templateVersion,
          status: translationStatus,
          updatedAt,
          content,
        })),
      boards: boardImages(boards, assessed.planned, assessed.values),
    },
  };
}

/* Documents and boards move together: converted documents with boards still in the old IDs mean something wrote a board
   after the conversion (an old browser tab), and a person must look */
function crossCheck(rows: PlannedRow[], boards: PlannedBoard[]): string[] {
  const converted = rows.length > 0 && rows.every(({ action }) => action === 'done');
  const pending = boards.filter(({ action }) => action === 'convert' || action === 'reset');
  return converted && pending.length
    ? [
        `The documents are already converted, but ${String(pending.length)} saved boards are not: a person must look first`,
      ]
    : [];
}

export class ConversionStopped extends Error {
  override name = 'ConversionStopped';
}

/** Sets bounds on the transaction, so a lock held elsewhere stops the tool instead of making it wait */
async function bound(tx: Db): Promise<void> {
  await tx.query(`set local lock_timeout = '5s'`);
  await tx.query(`set local statement_timeout = '30s'`);
}

/**
 * Writes the documents, in one transaction: it locks the rows, checks they are as the plan found them, writes, and
 * checks the result. Returns how many rows it wrote (0 when every row already held its document)
 */
export async function applyConversion(
  db: TransactionalDb,
  plan: ConversionPlan,
  targets: Targets,
): Promise<{ written: number; boards: { converted: number; reset: number } }> {
  if (plan.problems.length)
    throw new ConversionStopped(`The plan has problems:\n${plan.problems.join('\n')}`);
  return db.transaction(async (tx) => {
    await bound(tx);
    const rows = await readCurrent(tx, targets, true);
    const { planned, problems } = assess(rows, targets);
    if (problems.length) throw new ConversionStopped(`The database has changed:\n${problems.join('\n')}`);
    if (planned.every(({ action }) => action === 'done')) {
      /* Nothing to write for the documents: the boards must not need anything either */
      const boards = assessBoards(
        await readBoards(
          tx,
          targets.units.map(({ id }) => id),
          true,
        ),
        targets,
        plan.decisions,
      );
      const stop = [...boards.problems, ...crossCheck(planned, boards.planned)];
      if (stop.length) throw new ConversionStopped(`The database has changed:\n${stop.join('\n')}`);
      return { written: 0, boards: { converted: 0, reset: 0 } };
    }
    const expected = new Map(plan.rows.map((row) => [key(row.unitId, row.lang), row]));
    if (planned.length !== plan.rows.length)
      throw new ConversionStopped('The database has a different number of translations than the plan');
    for (const row of planned) {
      const before = expected.get(key(row.unitId, row.lang));
      if (
        before?.fingerprint !== row.fingerprint ||
        before.updatedAt !== row.updatedAt ||
        before.templateVersion !== row.templateVersion
      )
        throw new ConversionStopped(
          `The translation ${key(row.unitId, row.lang)} changed since the plan was made`,
        );
    }
    const documents = new Map(all(targets).map((unit) => [key(unit.id, unit.lang), unit]));
    let written = 0;
    for (const row of planned) {
      const document = documents.get(key(row.unitId, row.lang));
      if (!document) throw new ConversionStopped(`No document for ${key(row.unitId, row.lang)}`);
      const changed = await tx.query(
        `update unit_translations
         set content = $3::text::jsonb, template_version = $4, updated_at = now()
         where unit_id = $1 and lang = $2 and md5(content::text) = $5 and updated_at = $6::text::timestamptz
         returning unit_id`,
        [row.unitId, row.lang, json(document), document.templateVersion, row.fingerprint, row.updatedAt],
      );
      if (changed.length !== 1)
        throw new ConversionStopped(`The translation ${key(row.unitId, row.lang)} was not written`);
      written += 1;
    }
    const boards = await applyBoards(
      tx,
      targets,
      plan.boards,
      plan.decisions,
      (message) => new ConversionStopped(message),
    );
    const after = await readCurrent(tx, targets, false);
    const notDone = after.filter((row) => !(row.isTarget && row.templateVersion === 5));
    if (after.length !== documents.size || notDone.length)
      throw new ConversionStopped(
        `After writing, ${String(notDone.length)} translations do not hold their document: rolled back`,
      );
    return { written, boards };
  });
}

/**
 * Puts the before-images back, in one transaction, only over rows and boards still exactly as the conversion left them:
 * the content it wrote, with the timestamp of its transaction, which every row it wrote shares. A save after it, even
 * of the same content, moves that timestamp, and the revert refuses
 */
export async function revertConversion(
  db: TransactionalDb,
  before: Snapshot,
  targets: Targets,
): Promise<{ restored: number; boards: number }> {
  return db.transaction(async (tx) => {
    await bound(tx);
    const rows = await readCurrent(tx, targets, true);
    const written = before.rows.map((image) =>
      rows.find((each) => key(each.unitId, each.lang) === key(image.unitId, image.lang)),
    );
    const writtenAt = written[0]?.updatedAt;
    before.rows.forEach((image, at) => {
      const row = written[at];
      if (!row || !(row.isTarget && row.templateVersion === 5) || row.updatedAt !== writtenAt)
        throw new ConversionStopped(
          `The translation ${key(image.unitId, image.lang)} no longer holds the document the conversion wrote`,
        );
    });
    for (const image of before.rows) {
      const changed = await tx.query(
        `update unit_translations
         set content = $3::text::jsonb, template_version = $4, status = $5, updated_at = $6::text::timestamptz
         where unit_id = $1 and lang = $2 and updated_at = $7::text::timestamptz
         returning unit_id`,
        [
          image.unitId,
          image.lang,
          json(image.content),
          image.templateVersion,
          image.status,
          image.updatedAt,
          writtenAt,
        ],
      );
      if (changed.length !== 1)
        throw new ConversionStopped(`The translation ${key(image.unitId, image.lang)} was not restored`);
    }
    const boards = await revertBoards(
      tx,
      targets.units.map(({ id }) => id),
      before.boards,
      writtenAt,
      (message) => new ConversionStopped(message),
    );
    return { restored: before.rows.length, boards };
  });
}

/* ---- The command line ---- */

function databaseUrl(): URL {
  const url = process.env.DATABASE_URL;
  if (!url) throw new ConversionStopped('DATABASE_URL is not set');
  return new URL(url);
}

/**
 * Which database a URL names, without its password: protocol, user, host, port and database. The host alone is not enough:
 * on Supabase's shared pooler many projects have the same host, and the user (`postgres.<project ref>`) says which one.
 * A plan and a before-image record it, and apply and revert run only where it is the same
 */
export function databaseIdentity(url: URL): string {
  const protocol = url.protocol === 'postgresql:' ? 'postgres:' : url.protocol;
  const database = url.pathname.length > 1 ? url.pathname : '/postgres';
  return `${protocol}//${decodeURIComponent(url.username)}@${url.hostname.toLowerCase()}:${url.port || '5432'}${database}`;
}

/**
 * What a person types after --target to say which database they mean: the Supabase project ref (from the pooler's user
 * `postgres.<ref>`, or the direct host `db.<ref>.supabase.co`), or the host for any other database
 */
export function targetName(url: URL): string {
  const fromUser = /^[^.]+\.([a-z0-9]+)$/.exec(decodeURIComponent(url.username))?.[1];
  const fromHost = /^db\.([a-z0-9]+)\.supabase\.co$/.exec(url.hostname.toLowerCase())?.[1];
  return fromUser ?? fromHost ?? url.hostname.toLowerCase();
}

/** Refuses unless --target names this database and the file was made on exactly this database */
export function requireTarget(args: string[], url: URL, recorded: string): void {
  const given = optionValue(args, '--target');
  if (given !== targetName(url))
    throw new ConversionStopped(`--target must name the database of DATABASE_URL: ${targetName(url)}`);
  if (recorded !== databaseIdentity(url))
    throw new ConversionStopped(
      `The file was made on ${recorded}, not on ${databaseIdentity(url)}: make a new plan on this database`,
    );
}

const readFile = (path: string | URL): unknown => JSON.parse(readFileSync(path, 'utf8'));

/** Which v5 item each old card ID of Noa's story became (step 3 of docs/phone-catalog.md) */
const SAVED_BOARD_IDS = new URL(
  '../../frontend/src/content/stranger-v5/saved-board-ids.json',
  import.meta.url,
);

function optionValue(args: string[], name: string): string | undefined {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
}

async function main(args: string[]): Promise<void> {
  const [command, path] = args;
  if (!command || !path || !['plan', 'apply', 'revert'].includes(command)) {
    console.error(
      'Usage: convert-units-v5.ts plan <out-dir> | apply <plan.json> --target <project ref or host> | revert <before.json> --target <project ref or host>',
    );
    process.exitCode = 1;
    return;
  }
  const url = databaseUrl();
  const content = await loadReadyContentV5();
  const targets: Targets = {
    units: content.units,
    translations: content.translations,
    idMaps: { stranger: readFile(SAVED_BOARD_IDS) as Record<string, string> },
    /* As production loads them (container.ts) */
    baseline: v4Baseline(await loadReadyContent(undefined, undefined, { hideDevUnits: true })),
  };
  if (command === 'plan') {
    const db = postgresDb(url.href);
    try {
      const decisionsFile = optionValue(args, '--decisions');
      const decisions = decisionsFile ? (readFile(decisionsFile) as BoardDecisions) : {};
      const { plan, before } = await planConversion(db, targets, databaseIdentity(url), decisions);
      mkdirSync(path, { recursive: true });
      writeFileSync(join(path, 'plan.json'), `${JSON.stringify(plan, null, 2)}\n`);
      writeFileSync(join(path, 'before.json'), `${JSON.stringify(before, null, 2)}\n`);
      const counts = (action: RowAction) => plan.rows.filter((row) => row.action === action).length;
      const boards = (action: PlannedBoard['action']) =>
        plan.boards.filter((board) => board.action === action).length;
      console.log(
        `${databaseIdentity(url)}: ${String(counts('convert'))} translations to convert, ${String(counts('done'))} already converted; saved boards: ${String(boards('convert'))} to convert, ${String(boards('done'))} already converted, ${String(boards('keep'))} kept, ${String(boards('reset'))} reset; ${String(plan.problems.length)} problems`,
      );
      for (const problem of plan.problems) console.log(`  ${problem}`);
      if (plan.problems.length) process.exitCode = 2;
    } finally {
      await db.close();
    }
    return;
  }
  const db = postgresTransactionalDb(url.href);
  try {
    if (command === 'apply') {
      const plan = readFile(path) as ConversionPlan;
      requireTarget(args, url, plan.target);
      const { written, boards } = await applyConversion(db, plan, targets);
      console.log(
        `${databaseIdentity(url)}: wrote ${String(written)} translations, converted ${String(boards.converted)} saved boards, reset ${String(boards.reset)}`,
      );
    } else {
      const before = readFile(path) as Snapshot;
      requireTarget(args, url, before.target);
      const { restored, boards } = await revertConversion(db, before, targets);
      console.log(
        `${databaseIdentity(url)}: restored ${String(restored)} translations and ${String(boards)} saved boards`,
      );
    }
  } finally {
    await db.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
