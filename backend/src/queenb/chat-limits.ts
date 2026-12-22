/**
 * How many chat messages are answered: per player in a minute and in a day, and for everyone together in a day,
 * so that the cost of the AI service has a ceiling. Kept in the memory of this one server, like the login limits
 * (auth/login-limits.ts): a restart clears them, and several servers would need a shared store.
 *
 * Only times are kept, under the player's ID: never anything of a message.
 */
import { AppError } from '../errors/app-error.ts';

export interface ChatLimitSettings {
  perMinute: number;
  perDay: number;
  /** All players together */
  allPerDay: number;
}

/** The messages the AI answers: its cost */
export const CHAT_LIMITS: ChatLimitSettings = { perMinute: 5, perDay: 60, allPerDay: 2000 };
/**
 * Every message that reaches the game context, also those QueenB answers directly with no AI: a reply costs no AI
 * then, but still reads the database. Her safety replies are never counted
 */
export const CHAT_REQUEST_LIMITS: ChatLimitSettings = { perMinute: 20, perDay: 400, allPerDay: 40_000 };

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/* So that the map of players cannot grow without end */
const MAX_PLAYERS = 20_000;
const ALL = '*';

const limited = () => new AppError(429, 'chat_rate_limited', 'Too many chat messages');

/** The times of the messages answered in a moving window, by key */
class Window {
  readonly #times = new Map<string, number[]>();
  readonly #ms: number;

  constructor(ms: number) {
    this.#ms = ms;
  }

  /** Whether `key` may have one more within `limit`. Drops the times that left the window */
  allows(key: string, limit: number, now: number): boolean {
    const cutoff = now - this.#ms;
    const times = (this.#times.get(key) ?? []).filter((time) => time > cutoff);
    if (times.length === 0) this.#times.delete(key);
    else this.#times.set(key, times);
    if (!this.#times.has(key) && this.#times.size >= MAX_PLAYERS) {
      for (const [other, entries] of this.#times)
        if ((entries.at(-1) ?? 0) <= cutoff) this.#times.delete(other);
      if (this.#times.size >= MAX_PLAYERS) return false;
    }
    return times.length < limit;
  }

  record(key: string, now: number): void {
    const times = this.#times.get(key) ?? [];
    times.push(now);
    this.#times.set(key, times);
  }
}

export class ChatLimits {
  readonly #settings: ChatLimitSettings;
  readonly #minute = new Window(MINUTE_MS);
  readonly #day = new Window(DAY_MS);

  constructor(settings: ChatLimitSettings = CHAT_LIMITS) {
    this.#settings = settings;
  }

  /**
   * Counts one message of the player, or throws 429 `chat_rate_limited` when it is one too many. A refused message
   * is not counted, so waiting is enough; one that was counted stays counted even if no reply came, so that
   * retrying through an outage cannot pass the limit
   */
  take(playerId: string, now: Date): void {
    const time = now.getTime();
    const { perMinute, perDay, allPerDay } = this.#settings;
    if (
      !this.#minute.allows(playerId, perMinute, time) ||
      !this.#day.allows(playerId, perDay, time) ||
      !this.#day.allows(ALL, allPerDay, time)
    )
      throw limited();
    this.#minute.record(playerId, time);
    this.#day.record(playerId, time);
    this.#day.record(ALL, time);
  }
}
