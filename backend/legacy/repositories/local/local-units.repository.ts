import { parseUnit, type NewUnit, type UnitRecord } from '@beesafe/shared/legacy';
import type { UnitsRepository } from '../units.repository.ts';
import type { UnitRow } from '../../../src/repositories/local/local-data.ts';
import { timestamp, type LocalOptions } from '../../../src/repositories/local/options.ts';
import type { Store } from '../../../src/repositories/local/store.ts';

export class LocalUnitsRepository implements UnitsRepository {
  readonly #store: Store;
  readonly #ready: readonly UnitRecord[];
  /* The ready-made units' translations, by ID and then by language */
  readonly #translations = new Map<string, Map<string, UnitRecord>>();
  readonly #options: LocalOptions;
  /* The broken saved units already reported, so each is reported once */
  readonly #reported = new Set<string>();

  constructor(
    store: Store,
    ready: readonly UnitRecord[],
    options: LocalOptions,
    translations: readonly UnitRecord[] = [],
  ) {
    this.#store = store;
    this.#ready = ready;
    this.#options = options;
    for (const record of translations) {
      const byLang = this.#translations.get(record.unit.id) ?? new Map<string, UnitRecord>();
      byLang.set(record.unit.lang, record);
      this.#translations.set(record.unit.id, byLang);
    }
  }

  async listForPlayer(playerId: string, lang?: string): Promise<UnitRecord[]> {
    const saved = await this.#store.read((data) =>
      data.units.filter((row) => row.createdBy === playerId).map((row) => this.#toRecord(row)),
    );
    return structuredClone([
      ...this.#ready.map((record) => this.#inLang(record, lang)),
      ...saved.filter((record) => record !== null),
    ]);
  }

  async findById(id: string, lang?: string): Promise<UnitRecord | null> {
    const ready = this.#ready.find(({ unit }) => unit.id === id);
    if (ready) return structuredClone(this.#inLang(ready, lang));
    const row = await this.#store.read((data) => data.units.find((saved) => saved.id === id));
    return row ? structuredClone(this.#toRecord(row)) : null;
  }

  async create({ unit, createdBy }: NewUnit): Promise<UnitRecord> {
    const id = this.#options.newId();
    const row: UnitRow = {
      id,
      unit: { ...structuredClone(unit), id },
      createdBy,
      createdAt: timestamp(this.#options),
    };
    await this.#store.write((data) => data.units.push(row));
    return { unit: { ...structuredClone(unit), id }, createdBy, createdAt: row.createdAt };
  }

  /* A ready-made unit in `lang` when it has a translation in it */
  #inLang(record: UnitRecord, lang: string | undefined): UnitRecord {
    const translated = lang === undefined ? undefined : this.#translations.get(record.unit.id)?.get(lang);
    return translated ?? record;
  }

  /* A saved unit is upgraded to the current template when it is read. One that no longer fits it is left out and
     reported: one broken unit must not break the list of all of them */
  #toRecord(row: UnitRow): UnitRecord | null {
    const parsed = parseUnit(row.unit);
    if (parsed.ok)
      return { unit: { ...parsed.unit, id: row.id }, createdBy: row.createdBy, createdAt: row.createdAt };
    if (!this.#reported.has(row.id)) {
      this.#reported.add(row.id);
      this.#options.warn(
        `The saved unit "${row.id}" is left out, it does not fit the unit template: ${parsed.problems.map((p) => `${p.path} ${p.code}`).join(', ')}`,
      );
    }
    return null;
  }
}
