import type { TopicCount, TopicSignal, TopicSignalsRepository } from '../topic-signals.repository.ts';

/**
 * The marks in memory, gone when the server stops. Kept out of the JSON file store on purpose: on this computer
 * nothing about what students talk about should outlive the server
 */
export class MemoryTopicSignalsRepository implements TopicSignalsRepository {
  readonly #rows = new Map<string, TopicSignal>();

  note(signal: TopicSignal): Promise<void> {
    const key = JSON.stringify([signal.classId, signal.topic, signal.digest]);
    const saved = this.#rows.get(key);
    if (!saved || saved.day < signal.day) this.#rows.set(key, { ...signal });
    return Promise.resolve();
  }

  countSince(classId: string, since: string): Promise<TopicCount[]> {
    const counts = new Map<string, number>();
    for (const { classId: rowClass, topic, day } of this.#rows.values())
      if (rowClass === classId && day >= since) counts.set(topic, (counts.get(topic) ?? 0) + 1);
    return Promise.resolve([...counts].map(([topic, students]) => ({ topic, students })));
  }

  listSince(classId: string, since: string): Promise<Pick<TopicSignal, 'topic' | 'digest'>[]> {
    return Promise.resolve(
      [...this.#rows.values()]
        .filter((row) => row.classId === classId && row.day >= since)
        .map(({ topic, digest }) => ({ topic, digest })),
    );
  }

  forgetBefore(day: string): Promise<number> {
    let removed = 0;
    for (const [key, row] of this.#rows)
      if (row.day < day) {
        this.#rows.delete(key);
        removed += 1;
      }
    return Promise.resolve(removed);
  }
}
