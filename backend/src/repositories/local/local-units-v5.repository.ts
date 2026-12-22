import { randomUUID } from 'node:crypto';
import { parseUnitV5 } from '@beesafe/shared';
import type { NewUnitV5, UnitChangeV5, UnitRecordV5, UnitsV5Repository } from '../units-v5.repository.ts';
import type { UnitRow } from './local-data.ts';
import { MemoryStore } from './memory-store.ts';
import { defaultOptions, timestamp, type LocalOptions } from './options.ts';
import type { Store } from './store.ts';

/** Teacher drafts and published units in the same local store as their assignments. */
export class LocalUnitsV5Repository implements UnitsV5Repository {
  readonly #options: LocalOptions;
  readonly #store: Store;

  constructor(options: Partial<LocalOptions> = {}, store: Store = new MemoryStore()) {
    this.#options = { ...defaultOptions, ...options };
    this.#store = store;
  }

  create({ unit, createdBy, source }: NewUnitV5): Promise<UnitRecordV5> {
    const id = this.#options.newId();
    const createdAt = timestamp(this.#options);
    const document = { updatedAt: createdAt, revision: randomUUID(), source, status: 'draft' as const };
    const content = { ...structuredClone(unit), id };
    return this.#store.write((data) => {
      data.units.push({ id, unit: content, createdBy, createdAt, document });
      return structuredClone({ unit: content, createdBy, createdAt, ...document });
    });
  }

  update(id: string, { unit, expected }: UnitChangeV5): Promise<UnitRecordV5 | null> {
    return this.#store.write(({ units }) => {
      const row = units.find((each) => each.id === id);
      if (
        row?.document?.revision !== expected.revision ||
        row.document.status !== expected.status ||
        row.unit.lang !== unit.lang
      )
        return null;
      row.unit = { ...structuredClone(unit), id };
      row.document = { ...row.document, updatedAt: timestamp(this.#options), revision: randomUUID() };
      return this.#read(row);
    });
  }

  publish(id: string, expected: { revision: string }): Promise<UnitRecordV5 | null> {
    return this.#store.write(({ units }) => {
      const row = units.find((each) => each.id === id);
      if (row?.document?.revision !== expected.revision || row.document.status !== 'draft') return null;
      if (!this.#read(row)) return null;
      row.document = {
        ...row.document,
        status: 'approved',
        updatedAt: timestamp(this.#options),
        revision: randomUUID(),
      };
      return this.#read(row);
    });
  }

  listByCreator(playerId: string): Promise<UnitRecordV5[]> {
    return this.#store.read(({ units }) =>
      units
        .filter(({ createdBy }) => createdBy === playerId)
        .flatMap((row) => this.#read(row) ?? [])
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    );
  }

  findById(id: string): Promise<UnitRecordV5 | null> {
    return this.#store.read(({ units }) => this.#read(units.find((row) => row.id === id)));
  }

  #read(row: UnitRow | undefined): UnitRecordV5 | null {
    if (!row?.document) return null;
    const parsed = parseUnitV5(row.unit);
    if (!parsed.ok || parsed.unit.id !== row.id) {
      this.#options.warn('A saved unit does not fit the current template: ' + row.id);
      return null;
    }
    return structuredClone({
      unit: { ...parsed.unit, id: row.id },
      createdBy: row.createdBy,
      createdAt: row.createdAt,
      ...row.document,
    });
  }
}
