import { randomUUID } from 'node:crypto';
import { parseUnitV5 } from '@beesafe/shared';
import type { NewUnitV5, UnitChangeV5, UnitRecordV5, UnitsV5Repository } from '../units-v5.repository.ts';
import { timestamp, type LocalOptions } from './options.ts';

/**
 * Version 5 units kept in memory. It has a store of its own and does not use `LocalData` (the file format of the live
 * version 4 data), so nothing that is saved here can reach the version 4 repository or the file on disk. At the cutover the
 * file format takes it in and this class goes with the version 4 one
 */
export class LocalUnitsV5Repository implements UnitsV5Repository {
  readonly #rows = new Map<string, UnitRecordV5>();
  /* The revision of every edit, counted: opaque to everyone else */
  #edits = 0;
  readonly #options: LocalOptions;
  readonly #onCreated: (id: string) => void;

  /** `onCreated` hears each new unit's ID: the memory store's assignments check against it, as Postgres's foreign key does */
  constructor({ onCreated, ...options }: Partial<LocalOptions> & { onCreated?: (id: string) => void } = {}) {
    this.#onCreated =
      onCreated ??
      (() => {
        /* Nobody listens */
      });
    this.#options = {
      now: () => new Date(),
      newId: randomUUID,
      warn: (message) => {
        console.warn(message);
      },
      ...options,
    };
  }

  create({ unit, createdBy, source }: NewUnitV5): Promise<UnitRecordV5> {
    const id = this.#options.newId();
    const createdAt = timestamp(this.#options);
    const record: UnitRecordV5 = {
      unit: { ...structuredClone(unit), id },
      createdBy,
      createdAt,
      updatedAt: createdAt,
      revision: this.#nextRevision(),
      source,
      status: 'draft',
    };
    this.#rows.set(id, structuredClone(record));
    this.#onCreated(id);
    return Promise.resolve(structuredClone(record));
  }

  update(id: string, { unit, expected }: UnitChangeV5): Promise<UnitRecordV5 | null> {
    const row = this.#rows.get(id);
    if (row?.revision !== expected.revision || row.status !== expected.status || row.unit.lang !== unit.lang)
      return Promise.resolve(null);
    const changed: UnitRecordV5 = {
      ...row,
      unit: { ...structuredClone(unit), id },
      updatedAt: timestamp(this.#options),
      revision: this.#nextRevision(),
    };
    this.#rows.set(id, structuredClone(changed));
    return Promise.resolve(structuredClone(changed));
  }

  publish(id: string, expected: { revision: string }): Promise<UnitRecordV5 | null> {
    const row = this.#rows.get(id);
    if (row?.revision !== expected.revision || row.status !== 'draft') return Promise.resolve(null);
    const published: UnitRecordV5 = {
      ...row,
      status: 'approved',
      updatedAt: timestamp(this.#options),
      revision: this.#nextRevision(),
    };
    this.#rows.set(id, structuredClone(published));
    return Promise.resolve(structuredClone(published));
  }

  listByCreator(playerId: string): Promise<UnitRecordV5[]> {
    return Promise.resolve(
      [...this.#rows.values()]
        .filter(({ createdBy }) => createdBy === playerId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((row) => structuredClone(row)),
    );
  }

  #nextRevision(): string {
    this.#edits += 1;
    return String(this.#edits);
  }

  findById(id: string): Promise<UnitRecordV5 | null> {
    const row = this.#rows.get(id);
    if (!row) return Promise.resolve(null);
    const parsed = parseUnitV5(row.unit);
    if (!parsed.ok) {
      this.#options.warn(`The saved unit "${id}" does not fit the version 5 template`);
      return Promise.resolve(null);
    }
    return Promise.resolve(structuredClone(row));
  }
}
