import type { LocalData } from './local-data.ts';

/**
 * Where the local repositories keep their data: in memory (MemoryStore) or in a JSON file (FileStore).
 *
 * A write is all or nothing: `change` works on a copy, and the copy replaces the data only once it is saved. When
 * `change` throws, leaves the data in a shape the store does not keep (InvalidDataError), or saving fails, the data
 * stays as it was. Writes run one at a time, in the order they came.
 */
export interface Store {
  /** Runs `read` on the data and returns what it returns. `read` must not change the data */
  read<T>(read: (data: Readonly<LocalData>) => T): Promise<T>;
  /** Runs `change` on a copy of the data, saves the copy, and returns what `change` returned */
  write<T>(change: (data: LocalData) => T): Promise<T>;
}
