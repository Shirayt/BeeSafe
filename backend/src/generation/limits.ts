import { AppError } from '../errors/app-error.ts';

export interface GenerationLimitOptions {
  /** How many drafts one teacher may ask for in `windowMs` */
  perTeacher: number;
  windowMs: number;
  /** How many drafts the whole server may be writing at once */
  concurrent: number;
}

export const DEFAULT_GENERATION_LIMITS: GenerationLimitOptions = {
  perTeacher: 10,
  windowMs: 60 * 60 * 1000,
  concurrent: 4,
};

const MAX_TEACHERS = 5000;

/**
 * Caps what generation can cost: a teacher's requests in a moving window, one request at a time per teacher (a double click
 * must not pay twice), and a ceiling on all of them at once. In the memory of this one server, like the login limits
 */
export class GenerationLimits {
  readonly #options: GenerationLimitOptions;
  readonly #now: () => Date;
  readonly #times = new Map<string, number[]>();
  readonly #running = new Set<string>();

  constructor(
    options: GenerationLimitOptions = DEFAULT_GENERATION_LIMITS,
    now: () => Date = () => new Date(),
  ) {
    this.#options = options;
    this.#now = now;
  }

  /** Takes one request for `teacherId`, and returns what releases it. Throws 429 `generation_rate_limited` */
  acquire(teacherId: string): () => void {
    const now = this.#now().getTime();
    const { perTeacher, windowMs, concurrent } = this.#options;
    if (this.#running.has(teacherId)) throw this.#limited('one_at_a_time', 1);
    if (this.#running.size >= concurrent) throw this.#limited('busy', 5);
    const recent = (this.#times.get(teacherId) ?? []).filter((time) => time > now - windowMs);
    if (recent.length >= perTeacher) {
      const wait = Math.ceil(((recent[0] ?? now) + windowMs - now) / 1000);
      throw this.#limited('hourly_limit', wait);
    }
    if (this.#times.size >= MAX_TEACHERS && !this.#times.has(teacherId)) this.#forget(now - windowMs);
    recent.push(now);
    this.#times.set(teacherId, recent);
    this.#running.add(teacherId);
    return () => {
      this.#running.delete(teacherId);
    };
  }

  #forget(cutoff: number): void {
    for (const [id, times] of this.#times) if ((times.at(-1) ?? 0) <= cutoff) this.#times.delete(id);
  }

  #limited(reason: 'one_at_a_time' | 'busy' | 'hourly_limit', retryAfterSeconds: number): AppError {
    return new AppError(429, 'generation_rate_limited', 'Too many unit generation requests', {
      details: { reason, retryAfterSeconds },
    });
  }
}
