/** A session ends after this long without a request, and in any case after ABSOLUTE_MS */
export const IDLE_MS = 2 * 60 * 60 * 1000;
export const ABSOLUTE_MS = 8 * 60 * 60 * 1000;

/**
 * The sessions of the people who are signed in. A session is saved by the digest of its cookie (sessionDigest), so
 * what is saved cannot be used to sign in. The time is the server's, given by the caller
 */
export interface SessionsRepository {
  create(digest: string, playerId: string, now: Date): Promise<void>;
  /** The player of a session that has not ended, or null. Counts as activity, in one step with the check */
  touch(digest: string, now: Date): Promise<string | null>;
  /** Ends the session; nothing happens when there is none */
  remove(digest: string): Promise<void>;
}
