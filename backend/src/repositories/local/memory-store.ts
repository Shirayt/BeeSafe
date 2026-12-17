import { assertValidData, emptyData, type LocalData } from './local-data.ts';
import type { Store } from './store.ts';

/** A store that keeps the data in memory only. For tests, and for `DATA_STORE=memory` */
export class MemoryStore implements Store {
  #data: LocalData;

  constructor(data: LocalData = emptyData()) {
    assertValidData(data);
    this.#data = structuredClone(data);
  }

  read<T>(read: (data: Readonly<LocalData>) => T): Promise<T> {
    return Promise.resolve().then(() => read(this.#data));
  }

  write<T>(change: (data: LocalData) => T): Promise<T> {
    /* Synchronous, so one write never runs inside another */
    return Promise.resolve().then(() => {
      const draft = structuredClone(this.#data);
      const result = change(draft);
      assertValidData(draft);
      this.#data = draft;
      return result;
    });
  }
}
