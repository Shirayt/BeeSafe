import type { AddressForm, LoginRequest, SessionResponse } from '@beesafe/shared';
import { randomBytes, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import type { AuthProvider } from '../auth/auth-provider.ts';
import { AuthUnavailableError } from '../auth/auth-unavailable-error.ts';
import { identityDigest, sessionDigest } from '../auth/digests.ts';
import { LoginLimits } from '../auth/login-limits.ts';
import { AppError } from '../errors/app-error.ts';
import type { Account } from '../repositories/education.ts';
import type { SharedRepositories } from '../repositories/repositories.ts';

/* A refused login takes at least this long, so the time does not tell whether the ID number has an account */
const MIN_REFUSAL_MS = 600;
const SESSION_BYTES = 32;

/* What the client sees of an account; null when the account may not be used */
function profile(account: Account | null): SessionResponse | null {
  if (!account?.isActive || !account.authUserId || !account.displayName || !account.role) return null;
  return {
    playerId: account.playerId,
    displayName: account.displayName,
    role: account.role,
    addressForm: account.addressForm,
  };
}

const unauthorized = () => new AppError(401, 'session_required', 'Sign in to continue');

/** Login by ID number and password, and the sessions that follow. `provider` or `key` missing = login is off */
export class AuthService {
  readonly #repos: Pick<SharedRepositories, 'sessions' | 'accounts' | 'identities'>;
  readonly #provider: AuthProvider | null;
  readonly #key: string | undefined;
  readonly #now: () => Date;
  readonly #limits = new LoginLimits();

  constructor(
    repos: Pick<SharedRepositories, 'sessions' | 'accounts' | 'identities'>,
    provider: AuthProvider | null,
    key: string | undefined,
    now: () => Date,
  ) {
    this.#repos = repos;
    this.#provider = provider;
    this.#key = key;
    this.#now = now;
  }

  /** Counts a login attempt from this address; throws a 429 when there were too many */
  checkIp(ip: string): void {
    this.#limits.checkIp(ip, this.#now());
  }

  /**
   * Checks the ID number and the password, and starts a session. Every refusal is the same 401, whatever the reason.
   * `previous` is the session the browser had: it ends, so one person's session never goes on under another's login
   */
  async login({ idNumber, password }: LoginRequest, previous: string | null) {
    if (!this.#provider || !this.#key) throw new AuthUnavailableError('not_configured');
    const digest = identityDigest(idNumber, this.#key);
    this.#limits.checkAccount(digest, this.#now());
    const start = performance.now();
    const found = await this.#authenticate(this.#provider, digest, password).catch((error: unknown) => {
      this.#limits.notChecked(digest);
      throw error;
    });
    if (!found) {
      await delay(Math.max(0, MIN_REFUSAL_MS - (performance.now() - start)));
      throw new AppError(401, 'invalid_credentials', 'Invalid ID number or password');
    }
    this.#limits.succeeded(digest);
    const token = randomBytes(SESSION_BYTES).toString('base64url');
    if (previous) await this.logout(previous);
    await this.#repos.sessions.create(sessionDigest(token), found.playerId, this.#now());
    return { token, user: found.user };
  }

  /** The account behind an ID number and a password; null when they are wrong or the account may not be used */
  async #authenticate(provider: AuthProvider, digest: string, password: string) {
    const identity = await this.#repos.identities.findByDigest(digest);
    /* An unknown ID number goes through the same steps, with an alias and a player that do not exist */
    const authUserId = await provider.verify(
      identity?.authAlias ?? `${randomUUID()}@auth.beesafe.example`,
      password,
    );
    const account = await this.#repos.accounts.find(identity?.playerId ?? randomUUID());
    const user = profile(account);
    if (!identity || !authUserId || authUserId !== account?.authUserId || !user) return null;
    return { playerId: identity.playerId, user };
  }

  /** Who is signed in. Counts as activity. An account that was disabled loses its session here */
  async session(token: string | null) {
    if (!token) throw unauthorized();
    const playerId = await this.#repos.sessions.touch(sessionDigest(token), this.#now());
    if (!playerId) throw unauthorized();
    const user = profile(await this.#repos.accounts.find(playerId));
    if (!user) {
      await this.logout(token);
      throw unauthorized();
    }
    return { playerId, user };
  }

  /** How the app speaks to the person: feminine, masculine or neutral */
  async setAddressForm(playerId: string, addressForm: AddressForm) {
    const user = profile(await this.#repos.accounts.setAddressForm(playerId, addressForm));
    if (!user) throw unauthorized();
    return user;
  }

  /** Ends the session; nothing happens when there is none */
  async logout(token: string | null): Promise<void> {
    if (token) await this.#repos.sessions.remove(sessionDigest(token));
  }
}
