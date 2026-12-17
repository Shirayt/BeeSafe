import { describe, test, expect } from 'vitest';
import { ABSOLUTE_MS, IDLE_MS } from '../../../src/repositories/sessions.repository.ts';
import { PLAYER_1, type SetUp } from './setup.ts';

export function sessionsContract(setUp: SetUp) {
  const digest = 'ab'.repeat(32);
  const start = Date.UTC(2026, 11, 17);
  const at = (ms: number) => new Date(start + ms);
  async function fixture() {
    const { players, sessions } = await setUp();
    await players.findOrCreate(PLAYER_1);
    await sessions.create(digest, PLAYER_1, at(0));
    return sessions;
  }
  describe('session storage', () => {
    test('touch extends idle time but never the absolute lifetime', async () => {
      const sessions = await fixture();
      for (let ms = IDLE_MS / 2; ms < ABSOLUTE_MS; ms += IDLE_MS / 2)
        expect(await sessions.touch(digest, at(ms))).toBe(PLAYER_1);
      expect(await sessions.touch(digest, at(ABSOLUTE_MS))).toBeNull();
    });
    test('idle expiry is inclusive and a late request cannot move activity backwards', async () => {
      const sessions = await fixture();
      await sessions.touch(digest, at(5000));
      await sessions.touch(digest, at(1000));
      expect(await sessions.touch(digest, at(IDLE_MS + 2000))).toBe(PLAYER_1);
      expect(await sessions.touch(digest, at(2 * IDLE_MS + 2000))).toBeNull();
    });
    test('unknown and removed sessions never authenticate', async () => {
      const sessions = await fixture();
      expect(await sessions.touch('cd'.repeat(32), at(0))).toBeNull();
      await sessions.remove(digest);
      await sessions.remove(digest);
      expect(await sessions.touch(digest, at(1))).toBeNull();
    });
  });
}
