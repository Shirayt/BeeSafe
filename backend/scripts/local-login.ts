import { randomBytes, randomUUID } from 'node:crypto';
import express from 'express';
import type { UserRole } from '@beesafe/shared';
import { createApp } from '../src/app.ts';
import { identityDigest } from '../src/auth/digests.ts';
import { loadConfig } from '../src/config/env.ts';
import { createContainer } from '../src/container.ts';
import { createLogger } from '../src/logger.ts';
import { startServer } from '../src/server.ts';

export function localLoginConfig(env: NodeJS.ProcessEnv) {
  if (env.NODE_ENV === 'production' || env.DATA_STORE === 'supabase')
    throw new Error('Local login cannot run in production or with Supabase storage');
  return loadConfig({
    NODE_ENV: env.NODE_ENV,
    HOST: '127.0.0.1',
    PORT: env.PORT,
    CLIENT_ORIGIN: env.CLIENT_ORIGIN,
    LOG_LEVEL: env.LOG_LEVEL,
    DATA_STORE: 'memory',
    LOGIN_ID_HMAC_KEY: randomBytes(32).toString('hex'),
  });
}

export async function startLocalLogin(env: NodeJS.ProcessEnv) {
  const config = localLoginConfig(env);
  const logger = createLogger(config);
  const accounts = new Map<string, { id: string; password: string }>();
  const container = await createContainer({ ...config, NODE_ENV: 'test' }, logger, {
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
    return { idNumber, password };
  }
  await provision('000000001', 'beesafe-local', 'student');
  await provision('000000002', 'beesafe-local', 'teacher');
  const launcher = express();
  if (config.NODE_ENV === 'test') {
    // Only the isolated Playwright launcher can create fresh, independent fictional accounts.
    let nextId = 1000;
    launcher.post('/__test/accounts', express.json(), async (req, res) => {
      const { role, firstLogin } = req.body as { role?: unknown; firstLogin?: unknown };
      if (req.get('Origin') !== config.CLIENT_ORIGIN || (role !== 'student' && role !== 'teacher')) {
        res.sendStatus(400);
        return;
      }
      const id = String(nextId++).padStart(9, '0');
      res.json(await provision(id, randomBytes(18).toString('base64url'), role, firstLogin === true));
    });
  }
  launcher.use(createApp({ config, logger, container }));
  return startServer(launcher, { host: config.HOST, port: config.PORT, logger });
}
