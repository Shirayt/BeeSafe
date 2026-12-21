import { join } from 'node:path';
import { expect, test } from 'vitest';
import { demoCredentials, seedDemo, type DemoUser } from '../../scripts/demo-data.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';
import { migratedDatabase, pgliteDb } from '../fixtures/pglite.ts';
import { identityDigest } from '../../src/auth/digests.ts';
import { createPostgresSharedRepositories } from '../../src/repositories/postgres/create-postgres-shared-repositories.ts';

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
    const repos = createPostgresSharedRepositories(db);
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
    const teacher = await repos.identities.findByDigest(identityDigest('000000001', key));
    expect(await db.query('select owner_id from classes')).toEqual([{ owner_id: teacher?.playerId }]);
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
    /* A demo class that another teacher owns is not taken over */
    const otherTeacher = 'f3054f4a-2243-414e-a4d5-dd607d3be809';
    await db.query("insert into players(id,role) values ($1,'teacher')", [otherTeacher]);
    await db.query('update classes set owner_id=$1', [otherTeacher]);
    await expect(seedDemo(db, second, key, ensure)).rejects.toThrow('changed or archived');
    expect(await db.query('select owner_id from classes')).toEqual([{ owner_id: otherTeacher }]);
    await db.query('update classes set owner_id=$1', [teacher?.playerId]);
    await db.query('update players set is_active=false');
    await expect(seedDemo(db, second, key, ensure)).rejects.toThrow('conflict');
    expect(await db.query('select id from players where is_active')).toEqual([]);
  } finally {
    await pg.close();
  }
}, 15000);
