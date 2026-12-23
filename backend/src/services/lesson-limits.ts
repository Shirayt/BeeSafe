import { AppError } from '../errors/app-error.ts';

const PER_TEACHER = 20;
const WINDOW_MS = 24 * 60 * 60 * 1000;
const CONCURRENT = 4;
/* Above this many teachers in memory, the ones whose requests all left the window are forgotten */
const MAX_TEACHERS = 5000;

/**
 * Caps what adapting lessons can cost: a teacher's AI requests in the last 24 hours, one at a time per teacher, and a
 * ceiling on all of them at once. In the memory of this one server, like unit generation's limits
 */
export class LessonLimits {
  readonly #now: () => Date;
  readonly #times = new Map<string, number[]>();
  readonly #running = new Set<string>();

  constructor(now: () => Date = () => new Date()) {
    this.#now = now;
  }

  /**
   * Takes one request for `teacherId`, and returns what releases it. Throws 429: `lesson_busy`, which does not count as a
   * request, or `lesson_rate_limited`
   */
  acquire(teacherId: string): () => void {
    if (this.#running.has(teacherId) || this.#running.size >= CONCURRENT)
      throw new AppError(429, 'lesson_busy', 'Another lesson is still being written');
    const now = this.#now().getTime();
    const cutoff = now - WINDOW_MS;
    const recent = (this.#times.get(teacherId) ?? []).filter((time) => time > cutoff);
    const [oldest] = recent;
    if (oldest !== undefined && recent.length >= PER_TEACHER)
      throw new AppError(429, 'lesson_rate_limited', 'Too many lesson requests today', {
        details: { retryAfterSeconds: Math.ceil((oldest - cutoff) / 1000) },
      });
    if (this.#times.size >= MAX_TEACHERS && !this.#times.has(teacherId)) this.#forget(cutoff);
    this.#times.set(teacherId, [...recent, now]);
    this.#running.add(teacherId);
    return () => {
      this.#running.delete(teacherId);
    };
  }

  #forget(cutoff: number): void {
    for (const [id, times] of this.#times) if ((times.at(-1) ?? 0) <= cutoff) this.#times.delete(id);
  }
}
