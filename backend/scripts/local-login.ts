import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import express from 'express';
import type { UserRole } from '@beesafe/shared';
import { createApp } from '../src/app.ts';
import { identityDigest } from '../src/auth/digests.ts';
import { loadConfig } from '../src/config/env.ts';
import { createContainer } from '../src/container.ts';
import { createLogger } from '../src/logger.ts';
import type { Db } from '../src/repositories/postgres/db.ts';
import { startServer } from '../src/server.ts';
import { DEMO_LOGIN_IDS } from './demo-data.ts';
import { seedTopicDemo } from './topic-demo.ts';

/**
 * The generation settings of a .env file, and the OpenAI key generation shares with the chat, and nothing else:
 * local login never takes the database or Supabase settings from it (it refuses them), but a teacher trying a real
 * model keeps the key in backend/.env like the server does
 */
export function generationSettingsOf(envText: string): Record<string, string> {
  return Object.fromEntries(
    Object.entries(parseEnv(envText)).filter(
      (entry): entry is [string, string] =>
        (entry[0].startsWith('GENERATION_') || entry[0] === 'OPENAI_API_KEY') && entry[1] !== undefined,
    ),
  );
}

/** The settings of the chat's provider, the only ones the local server takes from backend/.env */
export const CHAT_ENV_KEYS = [
  'QUEENB_CHAT_PROVIDER',
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
  'GEMINI_THINKING_LEVEL',
  'OPENAI_API_KEY',
  'OPENAI_MODEL',
  'OPENAI_REASONING_EFFORT',
  'QUEENB_CHAT_CONTEXT',
] as const;

/**
 * The chat's provider settings in an env file's text, and nothing else of it: backend/.env may also say
 * DATA_STORE=supabase or hold the database's password, which the local server must never use
 */
export function chatEnvOf(text: string): Partial<Record<(typeof CHAT_ENV_KEYS)[number], string>> {
  const parsed = parseEnv(text);
  return Object.fromEntries(CHAT_ENV_KEYS.flatMap((key) => (parsed[key] ? [[key, parsed[key]]] : [])));
}

/** chatEnvOf backend/.env, or nothing when there is no such file */
export function readChatEnv(file: URL | string = new URL('../.env', import.meta.url)) {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw error;
  }
  return chatEnvOf(text);
}

export function localLoginConfig(env: NodeJS.ProcessEnv, { chat = false, alerts = false } = {}) {
  if (env.NODE_ENV === 'production' || env.DATA_STORE === 'supabase')
    throw new Error('Local login cannot run in production or with Supabase storage');
  return loadConfig({
    NODE_ENV: env.NODE_ENV,
    HOST: '127.0.0.1',
    PORT: env.PORT,
    CLIENT_ORIGIN: env.CLIENT_ORIGIN,
    CLIENT_DIR: env.CLIENT_DIR,
    LOG_LEVEL: env.LOG_LEVEL,
    GENERATION_PROVIDER: env.GENERATION_PROVIDER,
    GENERATION_MODEL: env.GENERATION_MODEL,
    GENERATION_API_KEY: env.GENERATION_API_KEY,
    GENERATION_MODERATOR: env.GENERATION_MODERATOR,
    GENERATION_REASONING_EFFORT: env.GENERATION_REASONING_EFFORT,
    /* The key generation shares with the chat: taken only by what uses it, OpenAI generation or --chat */
    ...((chat || env.GENERATION_PROVIDER === 'openai') && { OPENAI_API_KEY: env.OPENAI_API_KEY }),
    DATA_STORE: 'memory',
    LOGIN_ID_HMAC_KEY: randomBytes(32).toString('hex'),
    /* --chat: the chat with QueenB on, for testing it locally: with the fake provider (no AI service) unless
       QUEENB_CHAT_PROVIDER says openai or gemini */
    QUEENB_CHAT_ENABLED: String(chat),
    /* --alerts: the class's topics on, with a fictional class to show them (startLocalLogin) */
    CLASS_TOPIC_ALERTS: String(alerts),
    /* The demo shows exact counts ("19 of 30"); a real class sees them rounded down ("at least 15") */
    CLASS_TOPIC_EXACT_COUNTS: String(alerts),
    ...(chat && {
      QUEENB_CHAT_PROVIDER: env.QUEENB_CHAT_PROVIDER,
      GEMINI_API_KEY: env.GEMINI_API_KEY,
      GEMINI_MODEL: env.GEMINI_MODEL,
      GEMINI_THINKING_LEVEL: env.GEMINI_THINKING_LEVEL,
      OPENAI_MODEL: env.OPENAI_MODEL,
      OPENAI_REASONING_EFFORT: env.OPENAI_REASONING_EFFORT,
      QUEENB_CHAT_CONTEXT: env.QUEENB_CHAT_CONTEXT,
    }),
  });
}

/**
 * The rehearsal (docs/phone-catalog.md, section 20, B9): the version 5 server on Postgres, on a database the
 * caller made, never on one from the environment. The URL only satisfies the settings: the given database is used.
 */
export function rehearsalConfig(env: NodeJS.ProcessEnv) {
  if (env.NODE_ENV === 'production' || env.DATABASE_URL !== undefined || env.DATA_STORE === 'supabase')
    throw new Error(
      'The rehearsal makes its own database: it cannot run in production or with DATABASE_URL set',
    );
  return loadConfig({
    NODE_ENV: env.NODE_ENV,
    HOST: '127.0.0.1',
    PORT: env.PORT,
    CLIENT_ORIGIN: env.CLIENT_ORIGIN,
    CLIENT_DIR: env.CLIENT_DIR,
    LOG_LEVEL: env.LOG_LEVEL,
    DATA_STORE: 'supabase',
    DATABASE_URL: 'postgres://rehearsal.invalid/beesafe',
    LOGIN_ID_HMAC_KEY: randomBytes(32).toString('hex'),
  });
}

/** The teacher of the rehearsal's class: not one of the demo accounts, and below the IDs the tests make (from 1000) */
const REHEARSAL_TEACHER_ID = '000000099';

export interface LocalLoginOptions {
  emptyAssignments?: boolean;
  chat?: boolean;
  /** The class's topics on, and the demo class filled with fictional classmates and their marks (topic-demo.ts) */
  alerts?: boolean;
  /** The rehearsal: the version 5 server on this database, and one more student, with this player ID and login ID,
      whose saved boards the caller put there: in a class of their own, with every unit assigned, whatever
      `emptyAssignments` says, so the other accounts stay as the tests expect them */
  rehearsal?: { db: Db; boardStudent: { playerId: string; idNumber: string } };
}

export async function startLocalLogin(
  env: NodeJS.ProcessEnv,
  { emptyAssignments = false, rehearsal, chat = false, alerts = false }: LocalLoginOptions = {},
) {
  const config = rehearsal ? rehearsalConfig(env) : localLoginConfig(env, { chat, alerts });
  const logger = createLogger(config);
  const accounts = new Map<string, { id: string; password: string }>();
  const options = {
    chatDebug: chat && !rehearsal,
    testProvider: {
      verify: (alias: string, password: string) => {
        const user = accounts.get(alias);
        return Promise.resolve(user?.password === password ? user.id : null);
      },
    },
  };
  const container = await createContainer({ ...config, NODE_ENV: 'test' }, logger, {
    ...options,
    ...(rehearsal && { db: rehearsal.db }),
  });
  const { players, identities, accounts: profiles } = container.repositories;
  const key = config.LOGIN_ID_HMAC_KEY;
  async function provision(
    idNumber: string,
    password: string,
    role: UserRole,
    firstLogin = false,
    id: string = randomUUID(),
  ) {
    if (!key) throw new Error('Local login is missing its generated key');
    const authAlias = id + '@local.beesafe.example';
    await players.findOrCreate(id);
    await profiles.save({
      playerId: id,
      authUserId: id,
      displayName: role === 'teacher' ? 'Demo teacher' : 'Demo student',
      role,
      isActive: true,
      addressForm: firstLogin ? null : 'neutral',
    });
    await identities.create({
      playerId: id,
      identifierDigest: identityDigest(idNumber, key),
      authAlias,
      keyVersion: 1,
    });
    accounts.set(authAlias, { id, password });
    return { id, idNumber, password };
  }
  /* The demo student has not met QueenB yet: the welcome starts at its first step, the language */
  const student = await provision(DEMO_LOGIN_IDS.student, 'beesafe-local', 'student', true);
  const teacher = await provision(DEMO_LOGIN_IDS.teacher, 'beesafe-local', 'teacher');
  const { organizations, classes, memberships, assignments } = container.repositories;
  const org = await organizations.create({ name: 'BeeSafe', type: 'program' });
  const classroom = await classes.create({
    name: 'כיתת הדמו',
    organizationId: org.id,
    academicYear: null,
    ownerId: teacher.id,
  });
  await memberships.join(classroom.id, student.id);
  await memberships.join(classroom.id, teacher.id);
  /** Assign the ready-made units to one local class without duplicating setup logic for test accounts. */
  async function assignReadyUnits(classId: string, assignedBy = teacher.id) {
    for (const unitId of container.readyUnitIds) {
      await assignments.createMany({ classIds: [classId], unitId, assignedBy, dueAt: null });
      /* A student's units come in the order they were assigned (assigned_at). PGlite's clock ticks in milliseconds, not
         microseconds as Postgres's does, so in the rehearsal two quick assignments could share a time and come in any
         order: a wait of a few milliseconds keeps them in the order of the units */
      if (rehearsal) await new Promise((resolve) => setTimeout(resolve, 3));
    }
  }
  if (!emptyAssignments) await assignReadyUnits(classroom.id);
  if (alerts && !rehearsal) await seedTopicDemo(container, classroom.id);
  if (rehearsal) {
    const { playerId, idNumber } = rehearsal.boardStudent;
    const owner = await provision(REHEARSAL_TEACHER_ID, 'beesafe-local', 'teacher');
    const boardStudent = await provision(idNumber, 'beesafe-local', 'student', false, playerId);
    const rehearsalClass = await classes.create({
      name: 'Rehearsal class',
      organizationId: org.id,
      academicYear: null,
      ownerId: owner.id,
    });
    await memberships.join(rehearsalClass.id, boardStudent.id);
    await memberships.join(rehearsalClass.id, owner.id);
    await assignReadyUnits(rehearsalClass.id, owner.id);
  }
  const launcher = express();
  if (config.NODE_ENV === 'test') {
    // Only the isolated Playwright launcher can create fresh, independent fictional accounts.
    let nextId = 1000;
    launcher.post('/__test/accounts', express.json(), async (req, res) => {
      const { role, firstLogin, withAssignments } = req.body as {
        role?: unknown;
        firstLogin?: unknown;
        withAssignments?: unknown;
      };
      if (req.get('Origin') !== config.CLIENT_ORIGIN || (role !== 'student' && role !== 'teacher')) {
        res.sendStatus(400);
        return;
      }
      const id = String(nextId++).padStart(9, '0');
      const {
        id: playerId,
        idNumber,
        password,
      } = await provision(id, randomBytes(18).toString('base64url'), role, firstLogin === true);
      if (role === 'student' && withAssignments !== false) {
        const fixtureClass = await classes.create({
          name: 'Test class ' + id,
          organizationId: org.id,
          academicYear: null,
          ownerId: teacher.id,
        });
        await memberships.join(fixtureClass.id, playerId);
        await memberships.join(fixtureClass.id, teacher.id);
        await assignReadyUnits(fixtureClass.id);
      }
      res.json({ idNumber, password });
    });
  }
  launcher.use(createApp({ config, logger, container }));
  return startServer(launcher, { host: config.HOST, port: config.PORT, logger });
}
