/**
 * The demo: one organization, one class, one teacher and one student, all made up. seed-demo.ts writes them to
 * Supabase; the tests write them to Postgres in memory.
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { z } from 'zod';
import { identityDigest } from '../src/auth/digests.ts';
import type { Db } from '../src/repositories/postgres/db.ts';

/** A problem to fix by hand. Its message is written here, so it is safe to print */
export class DemoSeedError extends Error {
  override name = 'DemoSeedError';
}

/* Fixed IDs, so a second run finds what the first one made */
const org = 'f3054f4a-2243-414e-a4d5-dd607d3be801';
const classroom = 'f3054f4a-2243-414e-a4d5-dd607d3be802';
/* The ID numbers belong to nobody: after eight zeros the only right check digit is zero */
export const DEMO_LOGIN_IDS = { teacher: '000000001', student: '000000002' } as const;

const people = [
  {
    role: 'teacher',
    idNumber: DEMO_LOGIN_IDS.teacher,
    displayName: 'מורה לדוגמה',
    playerId: 'f3054f4a-2243-414e-a4d5-dd607d3be803',
  },
  {
    role: 'student',
    idNumber: DEMO_LOGIN_IDS.student,
    displayName: 'תלמידה לדוגמה',
    playerId: 'f3054f4a-2243-414e-a4d5-dd607d3be804',
  },
] as const;
const credentials = z.object({
  idNumber: z.string(),
  role: z.string(),
  authId: z.uuid(),
  password: z.string().min(20),
});
const manifest = z.object({ project: z.string(), accounts: z.array(credentials).length(2) });
type Manifest = z.infer<typeof manifest>;
export type DemoUser = z.infer<typeof credentials> & { alias: string };

/**
 * The demo's passwords and provider IDs, from `file`; made and saved there the first time. They are saved before
 * the accounts are made, so a run that stopped in the middle goes on with the same ones
 */
export async function demoCredentials(file: string, project: string): Promise<Manifest> {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 });
  try {
    const accounts = people.map(({ role, idNumber }) => ({
      role,
      idNumber,
      authId: randomUUID(),
      password: randomBytes(24).toString('base64url') + '!aA1',
    }));
    await writeFile(file, JSON.stringify({ project, accounts }, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error;
  }
  const saved = manifest.parse(JSON.parse(await readFile(file, 'utf8')));
  if (
    saved.project !== project ||
    people.some((p, i) => saved.accounts[i]?.role !== p.role || saved.accounts[i].idNumber !== p.idNumber)
  )
    throw new DemoSeedError(`${file} is of another project or another demo. Move it away and run again`);
  return saved;
}

/**
 * Writes the demo. Run it in one transaction, so a failure leaves nothing half done. What is already there stays as it
 * is; when it is not what the demo needs (an account that was disabled, say), it stops rather than change it.
 * `ensureUser` makes the user at the provider, when there is none
 */
export async function seedDemo(
  db: Db,
  saved: Manifest,
  key: string,
  ensureUser: (user: DemoUser) => Promise<void>,
) {
  await db.query(
    "insert into organizations(id,name,type) values ($1,'BeeSafe Demo','program') on conflict(id) do nothing",
    [org],
  );
  const users: DemoUser[] = [];
  for (const person of people) {
    const entry = saved.accounts.find((a) => a.idNumber === person.idNumber);
    if (!entry) throw new DemoSeedError('The credentials file has no entry for one of the people');
    const alias = `demo_${entry.authId}@auth.beesafe.example`;
    const digest = identityDigest(person.idNumber, key);
    const { playerId, displayName, role } = person;
    await db.query(
      `insert into players(id,auth_user_id,display_name,role,is_active)
 values ($1,$2,$3,$4,true) on conflict(id) do nothing`,
      [playerId, entry.authId, displayName, role],
    );
    await db.query(
      `insert into private.login_identities(player_id,identifier_digest,auth_alias,key_version)
 values ($1,decode($2,'hex'),$3,1) on conflict(player_id) do nothing`,
      [playerId, digest, alias],
    );
    const [match] = await db.query(
      `select 1 from players p join private.login_identities i on p.id=i.player_id
 where p.id=$1 and p.auth_user_id=$2 and p.role=$3 and p.is_active and p.display_name=$4
 and i.identifier_digest=decode($5,'hex') and i.auth_alias=$6 and i.key_version=1`,
      [playerId, entry.authId, role, displayName, digest, alias],
    );
    if (!match) throw new DemoSeedError(`The ${role} account conflicts with the one already there`);
    users.push({ ...entry, alias });
  }
  /* After the accounts, so the class is made with its owner */
  const owner = people[0].playerId;
  await db.query(
    "insert into classes(id,organization_id,name,owner_id) values ($1,$2,'Demo',$3) on conflict(id) do nothing",
    [classroom, org, owner],
  );
  const [group] = await db.query(
    `select 1 from classes c join organizations o on o.id=c.organization_id
 where c.id=$1 and o.id=$2 and o.name='BeeSafe Demo' and o.type='program' and o.is_active
 and c.name='Demo' and c.archived_at is null and c.owner_id=$3`,
    [classroom, org, owner],
  );
  if (!group) throw new DemoSeedError('The demo organization or class was changed or archived');
  for (const { playerId } of people) {
    await db.query(
      `insert into class_members(class_id,player_id) values($1,$2)
 on conflict(class_id,player_id) where left_at is null do nothing`,
      [classroom, playerId],
    );
  }
  for (const user of users) await ensureUser(user);
}
