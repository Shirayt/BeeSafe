import { randomBytes, randomUUID } from 'node:crypto';
import express from 'express';
import type { UserRole } from '@beesafe/shared';
import { createApp } from '../src/app.ts';
import { identityDigest } from '../src/auth/digests.ts';
import { loadConfig } from '../src/config/env.ts';
import { createContainer } from '../src/container.ts';
import { createV5DemoContainer } from '../src/container-v5.ts';
import { createLogger } from '../src/logger.ts';
import { startServer } from '../src/server.ts';
import { DEMO_LOGIN_IDS } from './demo-data.ts';

export function localLoginConfig(env: NodeJS.ProcessEnv) {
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
    ...(env.UNITS_V5_DEMO !== undefined && { UNITS_V5_DEMO: env.UNITS_V5_DEMO }),
    /* Passed on, never dropped: the launcher keeps its data in memory, and the settings refuse UNITS_V5 without Postgres,
       so asking for the version 5 server stops here instead of starting the live units in its place */
    ...(env.UNITS_V5 !== undefined && { UNITS_V5: env.UNITS_V5 }),
  });
}

export async function startLocalLogin(env: NodeJS.ProcessEnv, { emptyAssignments = false } = {}) {
  const config = localLoginConfig(env);
  const logger = createLogger(config);
  const accounts = new Map<string, { id: string; password: string }>();
  const options = {
    testProvider: {
      verify: (alias: string, password: string) => {
        const user = accounts.get(alias);
        return Promise.resolve(user?.password === password ? user.id : null);
      },
    },
  };
  /* One mode at a time: the version 5 demo (UNITS_V5_DEMO) or the live units */
  const container = config.UNITS_V5_DEMO
    ? await createV5DemoContainer({ ...config, NODE_ENV: 'test' }, logger, options)
    : await createContainer({ ...config, NODE_ENV: 'test' }, logger, options);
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
  async function assignReadyUnits(classId: string) {
    for (const unitId of container.readyUnitIds)
      await assignments.createMany({ classIds: [classId], unitId, assignedBy: teacher.id, dueAt: null });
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
