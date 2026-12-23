/**
 * The local demo of the class's topics (`npm run dev:alerts`): the demo class gets 29 fictional classmates, with no
 * login, and some of them get marks, as if their devices had sent them. With the demo student, the class has 30:
 *
 * - bullying: 19 students, so the red bulb is lit (19 of 30 is over a quarter); "19 of 30" is shown
 * - sharing: 6 students, a watch (amber): 6 of 30 is under a quarter
 * - strangers: 5 students, not shown: a class of 30 needs 20% of it, 6. When the demo student tells QueenB about a
 *   stranger, it is 6 and shows, the moment to show in a demo
 *
 * Only for the in-memory local login: nothing here is written anywhere else.
 */
import { randomUUID } from 'node:crypto';
import type { ClassTopic } from '@beesafe/shared';
import type { Container } from '../src/container.ts';

export const TOPIC_DEMO: readonly { topic: ClassTopic; students: number }[] = [
  { topic: 'bullying', students: 19 },
  { topic: 'sharing', students: 6 },
  { topic: 'strangers', students: 5 },
];
export const TOPIC_DEMO_CLASSMATES = 29;

export async function seedTopicDemo(container: Container, classId: string): Promise<void> {
  const { players, accounts, memberships } = container.repositories;
  const classmates: string[] = [];
  for (let n = 1; n <= TOPIC_DEMO_CLASSMATES; n++) {
    const playerId = randomUUID();
    await players.findOrCreate(playerId);
    await accounts.save({
      playerId,
      /* An active account needs one; with no login identity made for it, nobody can sign in as this classmate */
      authUserId: playerId,
      displayName: `תלמיד/ה ${String(n)}`,
      role: 'student',
      isActive: true,
      addressForm: 'neutral',
    });
    await memberships.join(classId, playerId);
    classmates.push(playerId);
  }
  /* Each topic from the next classmates in turn, so no student has two */
  let next = 0;
  for (const { topic, students } of TOPIC_DEMO)
    for (const playerId of classmates.slice(next, (next += students)))
      await container.classTopics.record({ playerId, role: 'student' }, [topic]);
}
