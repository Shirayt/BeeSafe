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
import { startServer } from '../src/server.ts';
import { DEMO_LOGIN_IDS } from './demo-data.ts';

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

export function localLoginConfig(env: NodeJS.ProcessEnv, { chat = false } = {}) {
  if (env.NODE_ENV === 'production' || env.DATA_STORE === 'supabase')
    throw new Error('Local login cannot run in production or with Supabase storage');
  return loadConfig({
    NODE_ENV: env.NODE_ENV,
    HOST: '127.0.0.1',
    PORT: env.PORT,
    CLIENT_ORIGIN: env.CLIENT_ORIGIN,
    CLIENT_DIR: env.CLIENT_DIR,
    LOG_LEVEL: env.LOG_LEVEL,
    DATA_STORE: 'memory',
    LOGIN_ID_HMAC_KEY: randomBytes(32).toString('hex'),
    /* --chat: the chat with QueenB on, for testing it locally: with the fake provider (no AI service) unless
       QUEENB_CHAT_PROVIDER says openai or gemini */
    QUEENB_CHAT_ENABLED: String(chat),
    ...(chat && {
      QUEENB_CHAT_PROVIDER: env.QUEENB_CHAT_PROVIDER,
      GEMINI_API_KEY: env.GEMINI_API_KEY,
      GEMINI_MODEL: env.GEMINI_MODEL,
      GEMINI_THINKING_LEVEL: env.GEMINI_THINKING_LEVEL,
      OPENAI_API_KEY: env.OPENAI_API_KEY,
      OPENAI_MODEL: env.OPENAI_MODEL,
      OPENAI_REASONING_EFFORT: env.OPENAI_REASONING_EFFORT,
      QUEENB_CHAT_CONTEXT: env.QUEENB_CHAT_CONTEXT,
    }),
  });
}

export async function startLocalLogin(
  env: NodeJS.ProcessEnv,
  { emptyAssignments = false, chat = false } = {},
) {
  const config = localLoginConfig(env, { chat });
  const logger = createLogger(config);
  const accounts = new Map<string, { id: string; password: string }>();
  const container = await createContainer({ ...config, NODE_ENV: 'test' }, logger, {
    chatDebug: chat,
    testProvider: {
      verify: (alias, password) => {
        const user = accounts.get(alias);
        return Promise.resolve(user?.password === password ? user.id : null);
      },
    },
  });
  const { players, identities, accounts: profiles } = container.repositories;
  const key = config.LOGIN_ID_HMAC_KEY;
  async function provision(idNumber: string, password: string, role: UserRole, firstLogin = false) {
    if (!key) throw new Error('Local login is missing its generated key');
    const id = randomUUID();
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
  const student = await provision(DEMO_LOGIN_IDS.student, 'beesafe-local', 'student');
  const teacher = await provision(DEMO_LOGIN_IDS.teacher, 'beesafe-local', 'teacher');
  const { organizations, classes, memberships, assignments, units } = container.repositories;
  const org = await organizations.create({ name: 'BeeSafe', type: 'program' });
  const classroom = await classes.create({ name: 'כיתת הדמו', organizationId: org.id, academicYear: null });
  await memberships.join(classroom.id, student.id);
  await memberships.join(classroom.id, teacher.id);
  /** Assign the ready-made units to one local class without duplicating setup logic for test accounts. */
  async function assignReadyUnits(classId: string) {
    for (const { unit, createdBy } of await units.listForPlayer(teacher.id)) {
      if (createdBy === null)
        await assignments.createMany({
          classIds: [classId],
          unitId: unit.id,
          assignedBy: teacher.id,
          dueAt: null,
        });
    }
  }
  if (!emptyAssignments) await assignReadyUnits(classroom.id);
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
