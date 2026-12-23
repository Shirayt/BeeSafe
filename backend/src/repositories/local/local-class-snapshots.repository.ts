import type { ClassSnapshotsRepository, ClassWeeklySnapshot } from '../class-snapshots.repository.ts';
import type { LocalData } from './local-data.ts';
import type { Store } from './store.ts';

export class LocalClassSnapshotsRepository implements ClassSnapshotsRepository {
  readonly #store: Store;

  constructor(store: Store) {
    this.#store = store;
  }

  async insertIfMissing({
    classId,
    weekStart,
    rulesVersion,
    metrics,
  }: ClassWeeklySnapshot): Promise<boolean> {
    const isSaved = (data: Readonly<LocalData>) =>
      data.classSnapshots.some((saved) => saved.classId === classId && saved.weekStart === weekStart);
    /* Most calls find the week's snapshot, so they only read: a write saves the whole data file */
    if (await this.#store.read(isSaved)) return false;
    const snapshot = structuredClone({ classId, weekStart, rulesVersion, metrics });
    /* Looked up again inside the write, so two calls at once save one */
    return this.#store.write((data) => {
      if (isSaved(data)) return false;
      data.classSnapshots.push(snapshot);
      return true;
    });
  }

  async listByClass(classId: string): Promise<ClassWeeklySnapshot[]> {
    const saved = await this.#store.read((data) =>
      data.classSnapshots.filter((snapshot) => snapshot.classId === classId),
    );
    return structuredClone(saved).sort((a, b) => (a.weekStart < b.weekStart ? -1 : 1));
  }
}
