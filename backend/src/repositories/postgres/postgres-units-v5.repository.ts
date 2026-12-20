import { randomUUID } from 'node:crypto';
import { parseUnitV5 } from '@beesafe/shared';
import type {
  NewUnitV5,
  UnitChangeV5,
  UnitRecordV5,
  UnitSourceV5,
  UnitStatusV5,
  UnitsV5Repository,
} from '../units-v5.repository.ts';
import { iso, json, type Db } from './db.ts';

/** The revision: the time the content last changed, to the microsecond Postgres keeps, as text */
const REVISION = (column: string): string =>
  `to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

interface Row {
  id: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  revision: string;
  source: UnitSourceV5;
  status: UnitStatusV5;
  content: unknown;
}

const SELECT = `select u.id, u.created_by::text as "createdBy", ${iso('u.created_at')} as "createdAt",
              ${iso('t.updated_at')} as "updatedAt", ${REVISION('t.updated_at')} as revision, u.source, u.status, t.content
       from units u
       join unit_translations t on t.unit_id = u.id and t.lang = u.original_lang`;
/* Never a ready-made unit, and only a version 5 document */
const KEPT = `u.source in ('teacher', 'ai') and t.template_version = 5`;

/** The schema's own tables, unchanged: `units` for what does not depend on the language, `unit_translations` for the document */
export class PostgresUnitsV5Repository implements UnitsV5Repository {
  readonly #db: Db;
  readonly #warn: (message: string) => void;

  constructor(db: Db, warn: (message: string) => void) {
    this.#db = db;
    this.#warn = warn;
  }

  async create({ unit, createdBy, source }: NewUnitV5): Promise<UnitRecordV5> {
    const id = randomUUID();
    const saved = { ...structuredClone(unit), id };
    /* One statement, so there is never a unit without its content, or content without its unit */
    const [row] = await this.#db.query<{
      createdAt: string;
      updatedAt: string;
      revision: string;
      status: UnitStatusV5;
    }>(
      `with unit as (
         insert into units (id, source, original_lang, created_by) values ($1, $2, $3, $4)
         returning created_at, status
       ), translation as (
         insert into unit_translations (unit_id, lang, template_version, content) values ($1, $3, $5, $6::text::jsonb)
         returning updated_at
       )
       select ${iso('unit.created_at')} as "createdAt", ${iso('translation.updated_at')} as "updatedAt",
              ${REVISION('translation.updated_at')} as revision, unit.status
       from unit, translation`,
      [id, source, unit.lang, createdBy, unit.templateVersion, json(saved)],
    );
    if (!row) throw new Error(`The unit "${id}" was not saved`);
    return {
      unit: saved,
      createdBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      revision: row.revision,
      source,
      status: row.status,
    };
  }

  async update(id: string, { unit, expected }: UnitChangeV5): Promise<UnitRecordV5 | null> {
    const saved = { ...structuredClone(unit), id };
    /* One statement: it writes only if the revision and status are still the ones the edit started from, so a second
       editor, or a publish, that came first is never overwritten. clock_timestamp() so two edits in one transaction
       or one millisecond still get different revisions */
    const [row] = await this.#db.query<Row>(
      `update unit_translations t
       set content = $2::text::jsonb, updated_at = clock_timestamp()
       from units u
       where u.id = $1 and t.unit_id = u.id and t.lang = u.original_lang and u.original_lang = $5
         and u.source in ('teacher', 'ai') and t.template_version = 5
         and u.status = $3 and ${REVISION('t.updated_at')} = $4
       returning u.id, u.created_by::text as "createdBy", ${iso('u.created_at')} as "createdAt",
                 ${iso('t.updated_at')} as "updatedAt", ${REVISION('t.updated_at')} as revision,
                 u.source, u.status, t.content`,
      [id, json(saved), expected.status, expected.revision, unit.lang],
    );
    return row ? this.#toRecord(row) : null;
  }

  async publish(id: string, expected: { revision: string }): Promise<UnitRecordV5 | null> {
    /* One statement: the translation and the unit change together, and only from this draft and revision. A concurrent
       edit locks the same translation row, so whichever comes second finds another revision or status and changes
       nothing. The new revision makes a page still editing the draft get 409 */
    const [row] = await this.#db.query<{ id: string }>(
      `with translation as (
         update unit_translations t
         set status = 'approved', updated_at = clock_timestamp()
         from units u
         where u.id = $1 and t.unit_id = u.id and t.lang = u.original_lang
           and ${KEPT} and u.status = 'draft' and ${REVISION('t.updated_at')} = $2
         returning t.unit_id
       )
       update units set status = 'approved' where id in (select unit_id from translation) returning id`,
      [id, expected.revision],
    );
    return row ? this.findById(row.id) : null;
  }

  async listByCreator(playerId: string): Promise<UnitRecordV5[]> {
    const rows = await this.#db.query<Row>(
      `${SELECT} where u.created_by::text = $1 and ${KEPT} order by u.created_at`,
      [playerId],
    );
    return rows.map((row) => this.#toRecord(row)).filter((record) => record !== null);
  }

  async findById(id: string): Promise<UnitRecordV5 | null> {
    const [row] = await this.#db.query<Row>(`${SELECT} where u.id = $1 and ${KEPT}`, [id]);
    return row ? this.#toRecord(row) : null;
  }

  /* One broken saved unit is reported and left out, as the version 4 repository does */
  #toRecord({
    id,
    createdBy,
    createdAt,
    updatedAt,
    revision,
    source,
    status,
    content,
  }: Row): UnitRecordV5 | null {
    const parsed = parseUnitV5(content);
    if (!parsed.ok) {
      this.#warn(
        `The saved unit "${id}" does not fit the version 5 template: ${parsed.problems.map((p) => `${p.path} ${p.code}`).join(', ')}`,
      );
      return null;
    }
    return { unit: { ...parsed.unit, id }, createdBy, createdAt, updatedAt, revision, source, status };
  }
}
