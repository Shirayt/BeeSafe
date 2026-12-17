import { AppError } from '../errors/app-error.ts';

/** How many logins may be tried in WINDOW_MS. A whole school often has one address, so that limit is generous */
export const ACCOUNT_ATTEMPTS = 5;
export const IP_ATTEMPTS = 300;
export const WINDOW_MS = 15 * 60 * 1000;
/* So that made-up ID numbers cannot fill the memory */
const MAX_KEYS = 20_000;

const limited = () => new AppError(429, 'login_rate_limited', 'Too many login attempts');

/** Counts attempts by key in a moving window */
class WindowLimit {
  readonly #attempts = new Map<string, number[]>();

  take(key: string, limit: number, now: number): void {
    const cutoff = now - WINDOW_MS;
    const times = (this.#attempts.get(key) ?? []).filter((time) => time > cutoff);
    if (this.#attempts.size >= MAX_KEYS && !this.#attempts.has(key)) {
      for (const [id, entries] of this.#attempts)
        if ((entries.at(-1) ?? 0) <= cutoff) this.#attempts.delete(id);
      if (this.#attempts.size >= MAX_KEYS) throw limited();
    }
    if (times.length >= limit) throw limited();
    times.push(now);
    this.#attempts.set(key, times);
  }

  /** Takes back the last attempt */
  undo(key: string): void {
    const times = this.#attempts.get(key);
    times?.pop();
    if (times?.length === 0) this.#attempts.delete(key);
  }

  clear(key: string): void {
    this.#attempts.delete(key);
  }
}

/** The login limits, kept in the memory of this one server. Several servers would need a shared store */
export class LoginLimits {
  readonly #accounts = new WindowLimit();
  readonly #ips = new WindowLimit();

  checkIp(ip: string, now: Date): void {
    this.#ips.take(ip, IP_ATTEMPTS, now.getTime());
  }

  checkAccount(digest: string, now: Date): void {
    this.#accounts.take(digest, ACCOUNT_ATTEMPTS, now.getTime());
  }

  /** The password could not be checked, so it was not a guess: an outage must not lock anyone out */
  notChecked(digest: string): void {
    this.#accounts.undo(digest);
  }

  /** A right password: the attempts before it no longer count */
  succeeded(digest: string): void {
    this.#accounts.clear(digest);
  }
}
