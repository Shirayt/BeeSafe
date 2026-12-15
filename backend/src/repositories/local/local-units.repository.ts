import { parseUnit, type NewUnit, type UnitRecord } from '@beesafe/shared';
import type { UnitsRepository } from '../units.repository.ts';
import type { UnitRow } from './local-data.ts';
import { timestamp, type LocalOptions } from './options.ts';
import type { Store } from './store.ts';

export class LocalUnitsRepository implements UnitsRepository {
  readonly #store: Store;
  readonly #ready: readonly UnitRecord[];
  readonly #options: LocalOptions;
  /* The broken saved units already reported, so each is reported once */
  readonly #reported = new Set<string>();

  constructor(store: Store, ready: readonly UnitRecord[], options: LocalOptions) {
    this.#store = store;
    this.#ready = ready;
    this.#options = options;
  }

  async listForPlayer(playerId: string): Promise<UnitRecord[]> {
    const saved = await this.#store.read((data) =>
      data.units.filter((row) => row.createdBy === playerId).map((row) => this.#toRecord(row)),
    );
    return structuredClone([...this.#ready, ...saved.filter((record) => record !== null)]);
  }

  async findById(id: string): Promise<UnitRecord | null> {
    const ready = this.#ready.find(({ unit }) => unit.id === id);
    if (ready) return structuredClone(ready);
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

  /* A saved unit is upgraded to the current template when it is read. One that no longer fits it is left out and
     reported, as the old site did: one broken unit must not break the list of all of them */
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
