import { ABSOLUTE_MS, IDLE_MS, type SessionsRepository } from '../sessions.repository.ts';

interface Entry {
  playerId: string;
  created: number;
  active: number;
}
const expired = (entry: Entry, now: number) =>
  now - entry.created >= ABSOLUTE_MS || now - entry.active >= IDLE_MS;

/** Sessions in memory, also with DATA_STORE=file: everyone signs in again when the server restarts */
export class MemorySessionsRepository implements SessionsRepository {
  readonly #entries = new Map<string, Entry>();
  create(digest: string, playerId: string, now: Date) {
    const time = now.getTime();
    for (const [key, entry] of this.#entries) if (expired(entry, time)) this.#entries.delete(key);
    if (this.#entries.has(digest)) return Promise.reject(new Error('Session already exists'));
    this.#entries.set(digest, { playerId, created: time, active: time });
    return Promise.resolve();
  }
  touch(digest: string, now: Date) {
    const entry = this.#entries.get(digest);
    if (!entry) return Promise.resolve(null);
    if (expired(entry, now.getTime())) {
      this.#entries.delete(digest);
      return Promise.resolve(null);
    }
    entry.active = Math.max(entry.active, now.getTime());
    return Promise.resolve(entry.playerId);
  }
  remove(digest: string) {
    this.#entries.delete(digest);
    return Promise.resolve();
  }
}
