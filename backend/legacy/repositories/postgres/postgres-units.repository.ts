import { randomUUID } from 'node:crypto';
import { isRecord } from '@beesafe/shared';
import { parseRichUnit, parseUnit, type NewUnit, type UnitRecord } from '@beesafe/shared/legacy';
import type { UnitsRepository } from '../units.repository.ts';
import { iso, json, type Db } from '../../../src/repositories/postgres/db.ts';

interface UnitRow {
  id: string;
  createdBy: string | null;
  createdAt: string;
  ready: boolean;
  content: unknown;
}

/* A ready-made unit is shown only while it is approved: syncReadyContent sets the ones the content withholds (units
   still being built, in production) to draft, and keeps their rows and the progress saved in them */
const SHOWN = `(u.source <> 'ready' or u.status = 'approved')`;

/* A unit with its content in the language asked for ($1) when it has an approved translation in it, and otherwise
   in the language it was written in. A null language never finds a translation */
const UNIT = `
  select u.id, u.created_by::text as "createdBy", ${iso('u.created_at')} as "createdAt",
         u.source = 'ready' as "ready", coalesce(tr.content, t.content) as content
  from units u
  join unit_translations t on t.unit_id = u.id and t.lang = u.original_lang
  left join unit_translations tr
    on tr.unit_id = u.id
      and u.source = 'ready'
      and tr.lang = $1::text
      and tr.lang <> u.original_lang
      and tr.status = 'approved'`;

export class PostgresUnitsRepository implements UnitsRepository {
  readonly #db: Db;
  readonly #warn: (message: string) => void;
  /* The broken saved units already reported, so each is reported once */
  readonly #reported = new Set<string>();

  readonly #withheld: Set<string>;
  constructor(db: Db, warn: (message: string) => void, withheld: readonly string[] = []) {
    this.#withheld = new Set(withheld);
    this.#db = db;
    this.#warn = warn;
  }

  async listForPlayer(playerId: string, lang?: string): Promise<UnitRecord[]> {
    /* The ready-made ones in their order, then the player's own in the order they were saved. created_by is
       compared as text, so an ID that is not a UUID finds no units rather than failing */
    const rows = await this.#db.query<UnitRow>(
      `${UNIT}
       where (u.source = 'ready' and u.status = 'approved') or u.created_by::text = $2
       order by u.source <> 'ready', u.position, u.created_at`,
      [lang ?? null, playerId],
    );
    return rows.map((row) => this.#toRecord(row)).filter((record) => record !== null);
  }

  async findById(id: string, lang?: string): Promise<UnitRecord | null> {
    const [row] = await this.#db.query<UnitRow>(`${UNIT} where u.id = $2 and ${SHOWN}`, [lang ?? null, id]);
    return row ? this.#toRecord(row) : null;
  }

  async create({ unit, createdBy }: NewUnit): Promise<UnitRecord> {
    const id = randomUUID();
    const saved = { ...structuredClone(unit), id };
    /* The unit and its content in one statement, so there is never one without the other */
    const [row] = await this.#db.query<{ createdAt: string }>(
      `with unit as (
         insert into units (id, source, original_lang, created_by) values ($1, 'teacher', $2, $3)
         returning created_at
       ), translation as (
         insert into unit_translations (unit_id, lang, template_version, content) values ($1, $2, $4, $5::text::jsonb)
         returning 1
       )
       select ${iso('unit.created_at')} as "createdAt" from unit, translation`,
      [id, unit.lang, createdBy, unit.templateVersion, json(saved)],
    );
    if (!row) throw new Error(`The unit "${id}" was not saved`);
    return { unit: saved, createdBy, createdAt: row.createdAt };
  }

  /* A unit is upgraded to the current template when it is read. One that no longer fits it is left out and
     reported: one broken unit must not break the list of all of them */
  #toRecord({ id, createdBy, createdAt, ready, content }: UnitRow): UnitRecord | null {
    if (ready && this.#withheld.has(id)) return null;
    const parsed = isRecord(content) && content.rich === true ? parseRichUnit(content) : parseUnit(content);
    if (parsed.ok)
      return ready
        ? { unit: { ...parsed.unit, id }, createdBy: null, createdAt: null }
        : { unit: { ...parsed.unit, id }, createdBy, createdAt };
    if (!this.#reported.has(id)) {
      this.#reported.add(id);
      this.#warn(
        `The saved unit "${id}" is left out, it does not fit the unit template: ${parsed.problems.map((p) => `${p.path} ${p.code}`).join(', ')}`,
      );
    }
    return null;
  }
}
