// The app as the server builds it, on a memory store, and a logger whose lines the tests can read.
import { randomBytes } from 'node:crypto';
import { sessionDigest } from '../../src/auth/digests.ts';
import { ME, OTHER } from './services.ts';
import type { UserRole } from '@beesafe/shared';
import { Writable } from 'node:stream';
import express, { type Express } from 'express';
import { pino } from 'pino';
import { createApp } from '../../src/app.ts';
import type { Config } from '../../src/config/env.ts';
import { createContainer, type Container, type ContainerOptions } from '../../src/container.ts';
import type { ErrorBody } from '../../src/errors/app-error.ts';
import type { Logger } from '../../src/logger.ts';
import { errorHandler, notFound } from '../../src/middleware/error-handler.ts';
import { requestLogger } from '../../src/middleware/request-logger.ts';

export const CLIENT_ORIGIN = 'http://localhost:5173';
export const STUDENT = 'df74893b-6dd0-455f-92df-a9fe045aaa43';
export const OTHER_STUDENT = 'bd5ecb32-4ee4-4c0d-8d65-cfbf75ccdb1a';

/** A logger that keeps its lines, parsed, in `lines` */
export function memoryLogger(): { logger: Logger; lines: Record<string, unknown>[] } {
  const lines: Record<string, unknown>[] = [];
  const stream = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(JSON.parse(chunk.toString()) as Record<string, unknown>);
      done();
    },
  });
  return { logger: pino({ level: 'debug' }, stream), lines };
}

/** Settings a test may turn on. Everything else is as on this computer, on a memory store */
export type TestSettings = Partial<Pick<Config, 'QUEENB_CHAT_ENABLED' | 'CLASS_TOPIC_ALERTS'>>;

export async function testContainer(
  logger: Logger,
  options: ContainerOptions = {},
  settings: TestSettings = {},
): Promise<Container> {
  return createContainer({ DATA_STORE: 'memory', DATA_FILE: '', ...settings }, logger, options);
}

/** The whole API on a memory store, empty but for the ready-made content */
export async function testApp(
  options: ContainerOptions = {},
  settings: TestSettings = {},
): Promise<{
  app: Express;
  lines: Record<string, unknown>[];
  meCookie: string;
  otherCookie: string;
  studentCookie: string;
  otherStudentCookie: string;
  repositories: Container['repositories'];
}> {
  const { logger, lines } = memoryLogger();
  const container = await testContainer(logger, options, settings);
  const { players, accounts, sessions } = container.repositories;
  async function provision(playerId: string, role: UserRole) {
    await players.findOrCreate(playerId);
    await accounts.save({
      playerId,
      role,
      displayName: role,
      authUserId: playerId,
      isActive: true,
      addressForm: 'neutral',
    });
    const token = randomBytes(32).toString('base64url');
    await sessions.create(sessionDigest(token), playerId, options.now?.() ?? new Date());
    return 'beesafe=' + token;
  }
  const meCookie = await provision(ME, 'teacher');
  const otherCookie = await provision(OTHER, 'teacher');
  const studentCookie = await provision(STUDENT, 'student');
  const otherStudentCookie = await provision(OTHER_STUDENT, 'student');
  const app = createApp({
    config: { CLIENT_ORIGIN, TRUST_PROXY_HOPS: 0 },
    container,
    logger,
  });
  return {
    app,
    lines,
    meCookie,
    otherCookie,
    studentCookie,
    otherStudentCookie,
    repositories: container.repositories,
  };
}

/**
 * A small app with the API's request logger and error handling around the given routes, for testing a
 * middleware or a helper on its own
 */
export function appWith(routes: (app: Express) => void, logger: Logger = memoryLogger().logger): Express {
  const app = express();
  app.use(requestLogger(logger));
  app.use(express.json());
  routes(app);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

/** The error in a response's body, typed. Supertest gives the body untyped */
export const errorOf = (response: { body: unknown }): ErrorBody['error'] =>
  (response.body as ErrorBody).error;
