/**
 * The showcase: a school with two classes of ten made-up students and their progress, for the teacher's dashboard, and
 * the QueenB program with the group that built BeeSafe. Only the guide, the group and the first class's
 * teacher can log in. The other teacher and the students are data alone: they have no ID number and no user at Supabase Auth. seed-showcase.ts writes it to
 * Supabase; the tests write it to Postgres in memory.
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { STAGE_COUNT } from '@beesafe/shared';
import { z } from 'zod';
import { identityDigest } from '../src/auth/digests.ts';
import type { Db } from '../src/repositories/postgres/db.ts';
import { DemoSeedError } from './demo-data.ts';
import type { EnsureUser } from './supabase-seed.ts';

/* Fixed IDs, all with one beginning: a second run finds what the first one made, and the showcase can be told apart */
const id = (n: number) => `5ee0beef-0000-4000-8000-${String(n).padStart(12, '0')}`;
const SCHOOL = id(1);
const QUEENB = id(2);
const GROUP = id(12);
const GUIDE = id(103);

/* ID numbers that belong to nobody: their check digit is wrong */
const GUIDE_LOGIN = '000000021';
const TEACHER_LOGIN = '000000011';
const MEMBER_LOGINS = ['000000051', '000000052', '000000053', '000000054', '000000055'] as const;

const SCHOOL_NAME = 'בית ספר אשקלון מרכז';
const ACADEMIC_YEAR = 'תשפ״ז';
const GROUP_UNITS = ['stranger', 'bully', 'share', 'feed'] as const;

/** A made-up student: the stages she finished in each of the class's units, and how many days ago she last played */
type StudentRow = readonly [name: string, first: number, second: number, daysAgo: number | null];

/* In the first class many stop before the time machine; the second is further on */
const CLASSES = [
  {
    id: id(10),
    name: 'ז׳1',
    teacher: { playerId: id(101), displayName: 'מיכל אשכנזי' },
    units: ['stranger', 'bully'],
    students: [
      ['נועה לביא', 4, 2, 0],
      ['תמר ביטון', 4, 4, 0],
      ['יובל שרעבי', 2, 0, 1],
      ['איתי מזרחי', 2, 0, 3],
      ['הילה רוזן', 2, 1, 0],
      ['רוני דהן', 2, 0, 2],
      ['אורי קפלן', 3, 0, 1],
      ['ליאן חדד', 1, 0, 9],
      ['עומר פרץ', 2, 0, 4],
      ['שקד אוחיון', 0, 0, null],
    ],
  },
  {
    id: id(11),
    name: 'ח׳2',
    teacher: { playerId: id(102), displayName: 'רונית שגב' },
    units: ['stranger', 'share'],
    students: [
      ['מאיה גבאי', 4, 4, 0],
      ['אלה וקנין', 4, 3, 1],
      ['דניאל טל', 4, 2, 0],
      ['סלמא נאסר', 4, 4, 2],
      ['יעל סויסה', 3, 1, 0],
      ['אדם זוהר', 4, 1, 1],
      ['לינוי צדוק', 3, 0, 5],
      ['נור עוואד', 4, 3, 0],
      ['גיא ימין', 1, 0, 12],
      ['אביגיל כרמי', 2, 0, 3],
    ],
  },
] as const satisfies readonly {
  id: string;
  name: string;
  teacher: { playerId: string; displayName: string };
  units: readonly [string, string];
  students: readonly StudentRow[];
}[];

/* The best score of each stage, and the points the scores go up by */
const STAGE_XP = [60, 180, 195, 150] as const;
const XP_STEP = 15;

/** A made-up score, between about half and all of the stage's best: the same one on every run */
function scoreOf(student: number, unit: number, stage: number): number {
  const share = 0.5 + ((student * 7 + stage * 5 + unit * 3) % 11) / 20;
  return Math.round(((STAGE_XP[stage - 1] ?? 0) * share) / XP_STEP) * XP_STEP;
}

/** The real names, which are not in git: backend/data/showcase-team.json */
const teamSchema = z.strictObject({
  guide: z.string().trim().min(1),
  members: z.array(z.string().trim().min(1)).length(MEMBER_LOGINS.length),
});
export type ShowcaseTeam = z.infer<typeof teamSchema>;

export async function readTeam(file: string): Promise<ShowcaseTeam> {
  try {
    return teamSchema.parse(JSON.parse(await readFile(file, 'utf8')));
  } catch {
    throw new DemoSeedError(
      `${file} must hold the names: { "guide": "…", "members": [${String(MEMBER_LOGINS.length)} names] }`,
    );
  }
}

interface Person {
  playerId: string;
  idNumber: string;
  displayName: string;
  role: 'teacher' | 'student';
}

/** Who can log in */
const peopleOf = (team: ShowcaseTeam): Person[] => [
  { playerId: GUIDE, idNumber: GUIDE_LOGIN, displayName: team.guide, role: 'teacher' },
  ...team.members.map((displayName, i) => ({
    playerId: id(301 + i),
    idNumber: MEMBER_LOGINS[i] ?? '',
    displayName,
    role: 'student' as const,
  })),
  { ...CLASSES[0].teacher, idNumber: TEACHER_LOGIN, role: 'teacher' },
];

const manifestSchema = z.object({
  project: z.string(),
  accounts: z.array(
    z.object({ name: z.string(), idNumber: z.string(), authId: z.uuid(), password: z.string().min(20) }),
  ),
});
type Manifest = z.infer<typeof manifestSchema>;

/**
 * The passwords and provider IDs, from `file`; made and saved there the first time, before the accounts are made, so
 * a run that stopped in the middle goes on with the same ones
 */
export async function showcaseCredentials(
  file: string,
  project: string,
  team: ShowcaseTeam,
): Promise<Manifest> {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 });
  let saved: Manifest = { project, accounts: [] };
  try {
    saved = manifestSchema.parse(JSON.parse(await readFile(file, 'utf8')));
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
  }
  if (saved.project !== project)
    throw new DemoSeedError(`${file} is of another project. Move it away and run again`);
  /* A login added to the showcase later joins the file; the ones already there stay as they are */
  const missing = peopleOf(team).filter(
    ({ idNumber }) => !saved.accounts.some((account) => account.idNumber === idNumber),
  );
  if (missing.length === 0) return saved;
  saved = {
    project,
    accounts: [
      ...saved.accounts,
      ...missing.map(({ displayName, idNumber }) => ({
        name: displayName,
        idNumber,
        authId: randomUUID(),
        password: randomBytes(12).toString('base64url') + '!aA1',
      })),
    ],
  };
  await writeFile(file, JSON.stringify(saved, null, 2) + '\n', { mode: 0o600 });
  return saved;
}

/** What the seed writes, to read before it is written. No ID numbers and no passwords */
export function describeShowcase(team: ShowcaseTeam): string {
  return [
    `Organization "${SCHOOL_NAME}" (school), ${ACADEMIC_YEAR}:`,
    ...CLASSES.map(
      ({ name, teacher, units, students }) =>
        `  Class ${name}, teacher ${teacher.displayName} (${teacher === CLASSES[0].teacher ? 'can' : 'cannot'} log in), units ${units.join(' + ')}, ${String(students.length)} students (cannot log in):\n    ${students.map(([student]) => student).join(', ')}`,
    ),
    'Organization "QueenB" (program):',
    `  Group "BeeSafe", guide ${team.guide} (can log in), units ${GROUP_UNITS.join(' + ')}`,
    `    ${team.members.join(', ')} (can log in, no progress)`,
  ].join('\n');
}

/**
 * Writes the showcase, in the caller's transaction. A second run changes only its own rows: the names, and the
 * students' last visits, counted again from `today` (YYYY-MM-DD). Progress and settings already there stay
 */
export async function seedShowcase(
  db: Db,
  { team, saved }: { team: ShowcaseTeam; saved: Manifest },
  key: string,
  ensureUser: EnsureUser,
  today: string,
): Promise<void> {
  for (const [organization, name, type] of [
    [SCHOOL, SCHOOL_NAME, 'school'],
    [QUEENB, 'QueenB', 'program'],
  ])
    await db.query('insert into organizations(id,name,type) values ($1,$2,$3) on conflict(id) do nothing', [
      organization,
      name,
      type,
    ]);

  const users = [];
  for (const { playerId, idNumber, displayName, role } of peopleOf(team)) {
    const entry = saved.accounts.find((account) => account.idNumber === idNumber);
    if (!entry) throw new DemoSeedError('The credentials file does not match the people');
    const alias = `showcase_${entry.authId}@auth.beesafe.example`;
    const digest = identityDigest(idNumber, key);
    /* A player who was data alone until now gets the provider ID of her new login */
    await db.query(
      `insert into players(id,auth_user_id,display_name,role,is_active) values ($1,$2,$3,$4,true)
 on conflict(id) do update set display_name=excluded.display_name, updated_at=now(),
 auth_user_id=case when exists(select 1 from private.login_identities i where i.player_id=players.id)
 then players.auth_user_id else excluded.auth_user_id end`,
      [playerId, entry.authId, displayName, role],
    );
    await db.query(
      `insert into private.login_identities(player_id,identifier_digest,auth_alias,key_version)
 values ($1,decode($2,'hex'),$3,1) on conflict(player_id) do nothing`,
      [playerId, digest, alias],
    );
    const [match] = await db.query(
      `select 1 from players p join private.login_identities i on p.id=i.player_id
 where p.id=$1 and p.auth_user_id=$2 and p.role=$3 and p.is_active
 and i.identifier_digest=decode($4,'hex') and i.auth_alias=$5`,
      [playerId, entry.authId, role, digest, alias],
    );
    if (!match) throw new DemoSeedError(`An account of a ${role} conflicts with the one already there`);
    users.push({ authId: entry.authId, password: entry.password, alias });
  }

  const makeClass = async (
    classId: string,
    organization: string,
    name: string,
    owner: string,
    units: readonly string[],
  ) => {
    await db.query(
      `insert into classes(id,organization_id,name,academic_year,owner_id) values ($1,$2,$3,$4,$5)
 on conflict(id) do nothing`,
      [classId, organization, name, ACADEMIC_YEAR, owner],
    );
    const [own] = await db.query(
      'select 1 from classes where id=$1 and organization_id=$2 and owner_id=$3 and archived_at is null',
      [classId, organization, owner],
    );
    if (!own) throw new DemoSeedError(`The class ${name} was changed or archived`);
    await join(classId, owner);
    for (const unit of units)
      await db.query(
        `insert into assignments(class_id,unit_id,assigned_by) values ($1,$2,$3)
 on conflict(class_id,unit_id) where archived_at is null do nothing`,
        [classId, unit, owner],
      );
  };
  const join = (classId: string, playerId: string) =>
    db.query(
      `insert into class_members(class_id,player_id) values ($1,$2)
 on conflict(class_id,player_id) where left_at is null do nothing`,
      [classId, playerId],
    );

  for (const [c, { id: classId, name, teacher, units, students }] of CLASSES.entries()) {
    /* An active player must have a provider ID. This one is of no user there, so nobody can log in with it */
    await db.query(
      `insert into players(id,auth_user_id,display_name,role,is_active) values ($1,$2,$3,'teacher',true)
 on conflict(id) do update set display_name=excluded.display_name, updated_at=now()`,
      [teacher.playerId, randomUUID(), teacher.displayName],
    );
    await makeClass(classId, SCHOOL, name, teacher.playerId, units);
    for (const [s, [student, first, second, daysAgo]] of students.entries()) {
      const playerId = id(1001 + c * 100 + s);
      /* As the teacher: a provider ID of nobody */
      await db.query(
        `insert into players(id,auth_user_id,display_name,role,is_active,last_visit)
 values ($1,$2,$3,'student',true,$4::date-$5::int)
 on conflict(id) do update set display_name=excluded.display_name, last_visit=excluded.last_visit, updated_at=now()`,
        [playerId, randomUUID(), student, today, daysAgo],
      );
      await join(classId, playerId);
      for (const [u, count] of [first, second].entries())
        for (let stage = 1; stage <= Math.min(count, STAGE_COUNT); stage++)
          await db.query(
            `insert into stage_scores(player_id,unit_id,stage,best_xp) values ($1,$2,$3,$4)
 on conflict(player_id,unit_id,stage) do nothing`,
            [playerId, units[u], stage, scoreOf(c * 10 + s, u, stage)],
          );
    }
  }

  await makeClass(GROUP, QUEENB, 'BeeSafe', GUIDE, GROUP_UNITS);
  for (const { playerId } of peopleOf(team).filter(({ role }) => role === 'student'))
    await join(GROUP, playerId);

  /* Last: a user made at the provider stays there also when the transaction fails */
  for (const user of users) await ensureUser(user);
}
