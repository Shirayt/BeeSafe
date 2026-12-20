// The version 5 demo as the server builds it on UNITS_V5_DEMO: a memory store, the ready-made version 5 units, two teachers
// and two students signed in.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { UserRole } from '@beesafe/shared';
import type { Express } from 'express';
import { createApp } from '../../src/app.ts';
import { sessionDigest } from '../../src/auth/digests.ts';
import { createV5DemoContainer, type ContainerV5, type V5DemoOptions } from '../../src/container-v5.ts';
import type { GenerationSettings } from '../../src/generation/setup.ts';
import { CLIENT_ORIGIN, memoryLogger, OTHER_STUDENT, STUDENT } from './app.ts';
import { ME, OTHER } from './services.ts';

export async function testAppV5(
  generation: V5DemoOptions['generation'] = {},
  /** Generation settings and registered vendors, as the server would read them */
  {
    settings = {},
    plugins,
  }: { settings?: Partial<GenerationSettings>; plugins?: V5DemoOptions['plugins'] } = {},
): Promise<{
  app: Express;
  teacherCookie: string;
  otherTeacherCookie: string;
  studentCookie: string;
  otherStudentCookie: string;
  repositories: ContainerV5['repositories'];
  /** The ready-made units: the IDs the container reports */
  readyUnitIds: string[];
  /** What the server logged, parsed */
  lines: Record<string, unknown>[];
  /** The teacher's and the student's player IDs */
  ids: { teacher: string; student: string };
}> {
  const { logger, lines } = memoryLogger();
  const container = await createV5DemoContainer({ DATA_STORE: 'memory', ...settings }, logger, {
    generation,
    ...(plugins && { plugins }),
  });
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
    await sessions.create(sessionDigest(token), playerId, new Date());
    return 'beesafe=' + token;
  }
  return {
    app: createApp({
      config: { CLIENT_ORIGIN, TRUST_PROXY_HOPS: 0, UNITS_V5_DEMO: true },
      container,
      logger,
    }),
    teacherCookie: await provision(ME, 'teacher'),
    otherTeacherCookie: await provision(OTHER, 'teacher'),
    studentCookie: await provision(STUDENT, 'student'),
    otherStudentCookie: await provision(OTHER_STUDENT, 'student'),
    repositories: container.repositories,
    readyUnitIds: container.readyUnitIds,
    lines,
    ids: { teacher: ME, student: STUDENT },
  };
}

/** A valid draft written for the contract, for a unit with an ID and topic the game has never seen */
export const exampleDraft = (name: 'unit-minimal' | 'unit-complete'): Record<string, unknown> =>
  JSON.parse(readFileSync(new URL(`../../../docs/examples/${name}.json`, import.meta.url), 'utf8')) as Record<
    string,
    unknown
  >;
