import { join } from 'node:path';
import { expect, test } from 'vitest';
import { demoCredentials, seedDemo, type DemoUser } from '../../scripts/demo-data.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';
import { migratedDatabase, pgliteDb } from '../fixtures/pglite.ts';
import { identityDigest } from '../../src/auth/digests.ts';
import { createPostgresRepositories } from '../../src/repositories/postgres/create-postgres-repositories.ts';

test('two demo runs reuse credentials, identities and memberships without resetting players', async () => {
  const file = join(await temporaryFolder(), 'demo.json');
  const key = 'ab'.repeat(32);
  const users = new Map<string, DemoUser>();
  const ensure = (user: DemoUser) => {
    const previous = users.get(user.authId);
    if (previous) expect(user).toEqual(previous);
    users.set(user.authId, user);
    return Promise.resolve();
  };
  const pg = await migratedDatabase();
  try {
    const db = pgliteDb(pg);
    const repos = createPostgresRepositories(db);
    const first = await demoCredentials(file, 'demo');
    await seedDemo(db, first, key, ensure);
    await db.query("update players set address_form='neutral'");
    const second = await demoCredentials(file, 'demo');
    expect(second).toEqual(first);
    await seedDemo(db, second, key, ensure);
    expect(users.size).toBe(2);
    for (const [table, count] of [
      ['organizations', 1],
      ['classes', 1],
      ['class_members', 2],
      ['players', 2],
      ['private.login_identities', 2],
    ] as const)
      expect(await db.query(`select count(*)::int as n from ${table}`)).toEqual([{ n: count }]);
    for (const user of users.values()) {
      const identity = await repos.identities.findByDigest(identityDigest(user.idNumber, key));
      if (!identity) throw new Error('Missing identity');
      expect(await repos.accounts.find(identity.playerId)).toMatchObject({
        role: user.role,
        isActive: true,
        addressForm: 'neutral',
        authUserId: user.authId,
      });
      expect(user.idNumber).toMatch(/^00000000[12]$/);
    }
    await db.query('update players set is_active=false');
    await expect(seedDemo(db, second, key, ensure)).rejects.toThrow('conflict');
    expect(await db.query('select id from players where is_active')).toEqual([]);
  } finally {
    await pg.close();
  }
}, 15000);
