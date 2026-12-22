import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { describeShowcase, seedShowcase, showcaseCredentials } from '../../scripts/showcase-data.ts';
import type { SeedUser } from '../../scripts/supabase-seed.ts';
import { identityDigest } from '../../src/auth/digests.ts';
import { createPostgresSharedRepositories } from '../../src/repositories/postgres/create-postgres-shared-repositories.ts';
import { ClassAssignmentsService } from '../../src/services/class-assignments.service.ts';
import { migratedDatabase, pgliteDb } from '../fixtures/pglite.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';

const team = { guide: 'Guide', members: ['One', 'Two', 'Three', 'Four', 'Five'] };
const key = 'ab'.repeat(32);

/** The check digit of an Israeli ID number is right */
const isRealId = (idNumber: string) =>
  Array.from(idNumber, (digit, i) => {
    const n = Number(digit) * ((i % 2) + 1);
    return n > 9 ? n - 9 : n;
  }).reduce((sum, n) => sum + n, 0) %
    10 ===
  0;

test('the showcase: two classes with progress, the QueenB group, and logins for the group and one teacher only', async () => {
  const file = join(await temporaryFolder(), 'showcase.json');
  const saved = await showcaseCredentials(file, 'demo', team);
  expect(saved.accounts).toHaveLength(7);
  /* A file from before the teacher had a login: she joins it, and the others stay */
  const before = { ...saved, accounts: saved.accounts.slice(0, 6) };
  const olderFile = join(await temporaryFolder(), 'older.json');
  await writeFile(olderFile, JSON.stringify(before));
  const joined = await showcaseCredentials(olderFile, 'demo', team);
  expect(joined.accounts).toHaveLength(7);
  expect(joined.accounts.slice(0, 6)).toEqual(before.accounts);

  for (const { idNumber } of saved.accounts) expect(isRealId(idNumber), idNumber).toBe(false);
  const plan = describeShowcase(team);
  for (const { idNumber, password } of saved.accounts) {
    expect(plan).not.toContain(idNumber);
    expect(plan).not.toContain(password);
  }

  const users = new Map<string, SeedUser>();
  const ensure = (user: SeedUser) => {
    users.set(user.authId, user);
    return Promise.resolve();
  };
  const pg = await migratedDatabase();
  try {
    const db = pgliteDb(pg);
    for (const [i, unit] of ['stranger', 'bully', 'share', 'feed'].entries())
      await db.query(
        "insert into units(id,source,status,original_lang,position) values ($1,'ready','approved','he',$2)",
        [unit, i],
      );
    /* The teacher was there before, as data alone */
    await db.query(
      "insert into players(id,auth_user_id,display_name,role,is_active) values ('5ee0beef-0000-4000-8000-000000000101',gen_random_uuid(),'מיכל אשכנזי','teacher',true)",
    );
    await seedShowcase(db, { team, saved }, key, ensure, '2026-12-22');

    /* As the teacher's dashboard reads it */
    const repos = createPostgresSharedRepositories(db);
    const service = new ClassAssignmentsService(repos, {
      readyUnits: () => Promise.resolve([]),
      titleOf: (unitId) => Promise.resolve(unitId),
      isAssignable: () => Promise.resolve(true),
    });
    const classesOf = async (teacher: string) => {
      const [player] = await db.query<{ id: string }>('select id from players where display_name=$1', [
        teacher,
      ]);
      if (!player) throw new Error('Missing teacher');
      const { classes } = await service.list(player.id);
      return Promise.all(
        classes.map(async ({ id, name }) => ({ name, ...(await service.progress(player.id, id)) })),
      );
    };
    const [first] = await classesOf('מיכל אשכנזי');
    expect(first?.name).toBe('ז׳1');
    expect(first?.units.map(({ unitId }) => unitId).sort()).toEqual(['bully', 'stranger']);
    const stranger = first?.units.find(({ unitId }) => unitId === 'stranger');
    expect(stranger?.students).toHaveLength(10);
    expect(stranger?.students.find(({ name }) => name === 'נועה לביא')).toMatchObject({
      done: true,
      lastVisit: '2026-12-22',
    });
    expect(stranger?.students.find(({ name }) => name === 'ליאן חדד')).toMatchObject({
      stages: [1],
      lastVisit: '2026-12-13',
    });
    expect(stranger?.students.find(({ name }) => name === 'שקד אוחיון')).toMatchObject({
      stages: [],
      lastVisit: null,
    });
    const [group] = await classesOf(team.guide);
    expect(group?.units).toHaveLength(4);
    expect(group?.units[0]?.students.map(({ name }) => name).sort()).toEqual([...team.members].sort());

    /* Only 7 of the 28 can log in */
    const count = async (from: string) =>
      (await db.query<{ n: number }>(`select count(*)::int as n from ${from}`))[0]?.n;
    expect(await count('players')).toBe(28);
    expect(await count('private.login_identities')).toBe(7);
    expect(users.size).toBe(7);

    const guide = await repos.identities.findByDigest(identityDigest('000000021', key));
    expect(guide && (await repos.accounts.find(guide.playerId))).toMatchObject({
      role: 'teacher',
      isActive: true,
    });
    expect(await count('stage_scores where best_xp < 30 or best_xp > 195')).toBe(0);

    /* A second run, on the next day: the visits move, a name changes, and what the group did stays */
    await db.query("update players set address_form='neutral'");
    const scores = await count('stage_scores');
    const renamed = { ...team, members: ['Uno', ...team.members.slice(1)] };
    const again = await showcaseCredentials(file, 'demo', renamed);
    expect(again).toEqual(saved);
    await seedShowcase(db, { team: renamed, saved: again }, key, ensure, '2026-12-23');
    expect(await count('players')).toBe(28);
    expect(await count('class_members')).toBe(28);
    expect(await count('assignments')).toBe(8);
    expect(await count('stage_scores')).toBe(scores);
    expect(await count("players where address_form='neutral'")).toBe(28);
    expect(await count("players where display_name='Uno'")).toBe(1);
    expect(await count("players where last_visit='2026-12-23'")).toBe(7);
    await expect(showcaseCredentials(file, 'other', team)).rejects.toThrow('another project');
  } finally {
    await pg.close();
  }
}, 20000);
