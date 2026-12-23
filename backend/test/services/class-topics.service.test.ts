import { randomUUID } from 'node:crypto';
import { CLASS_TOPIC_RULES, minStudentsFor, type ClassTopic } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { NotFoundError } from '../../src/errors/app-error.ts';
import { ClassTopicsService, dayOf } from '../../src/services/class-topics.service.ts';
import { ME, NOW, OTHER, setUpServices } from '../fixtures/services.ts';

/** A class of ME's with `size` active students, and the service on it. Exact counts, as in the demo, unless told */
async function classOf(size: number, { enabled = true, exactCounts = true, now = () => NOW } = {}) {
  const { repositories } = await setUpServices(now);
  const person = async (playerId: string, role: 'student' | 'teacher', isActive = true) => {
    await repositories.players.findOrCreate(playerId);
    await repositories.accounts.save({
      playerId,
      authUserId: playerId,
      displayName: role,
      role,
      isActive,
      addressForm: null,
    });
  };
  await person(ME, 'teacher');
  await person(OTHER, 'teacher');
  const org = await repositories.organizations.create({ name: 'QueenB', type: 'program' });
  const classroom = await repositories.classes.create({
    organizationId: org.id,
    name: 'A',
    academicYear: null,
    ownerId: ME,
  });
  const students: string[] = [];
  for (let n = 0; n < size; n++) {
    const id = randomUUID();
    await person(id, 'student');
    await repositories.memberships.join(classroom.id, id);
    students.push(id);
  }
  const service = new ClassTopicsService(repositories, { enabled, exactCounts, secret: 'test-secret', now });
  /** The first `count` students each raise the topic */
  const raise = async (topic: ClassTopic, count: number, from = 0) => {
    for (const playerId of students.slice(from, from + count))
      await service.record({ playerId, role: 'student' }, [topic]);
  };
  return { repositories, service, classroom, students, raise, person };
}

describe('what the teacher sees', () => {
  test('in the demo, 19 of 30 students on bullying lights the red bulb, and the counts are exact', async () => {
    const { service, classroom, raise } = await classOf(30);
    await raise('bullying', 19);
    await raise('sharing', 6, 19);
    expect(await service.forClass(ME, classroom.id)).toEqual({
      status: 'on',
      classSize: 30,
      windowDays: CLASS_TOPIC_RULES.windowDays,
      minStudents: 6,
      minPercent: CLASS_TOPIC_RULES.minPercent,
      counts: 'exact',
      topics: [
        { topic: 'bullying', level: 'alert', students: 19 },
        { topic: 'sharing', level: 'watch', students: 6 },
      ],
    });
  });

  test('a real class sees the same counts rounded down to fives, "at least"; the bulb follows the true count', async () => {
    const { service, classroom, raise } = await classOf(30, { exactCounts: false });
    await raise('bullying', 19);
    await raise('sharing', 6, 19);
    await raise('strangers', 5, 25);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({
      counts: 'atLeast',
      topics: [
        { topic: 'bullying', level: 'alert', students: 15 },
        /* 6 rounds down to 5, below this class's minimum of 6, so it shows as "at least 6" */
        { topic: 'sharing', level: 'watch', students: 6 },
      ],
    });
  });

  test('exact counts are off unless asked for', async () => {
    const { repositories, classroom, students } = await classOf(10);
    const service = new ClassTopicsService(repositories, {
      enabled: true,
      secret: 'test-secret',
      now: () => NOW,
    });
    for (const playerId of students.slice(0, 7))
      await service.record({ playerId, role: 'student' }, ['bullying']);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({
      counts: 'atLeast',
      topics: [{ students: 5 }],
    });
  });

  test('the red bulb lights from a quarter of the class: 7 of 30 is a watch, 8 of 30 an alert', async () => {
    const { service, classroom, raise } = await classOf(30);
    await raise('bullying', 7);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({
      topics: [{ topic: 'bullying', level: 'watch', students: 7 }],
    });
    await raise('bullying', 1, 7);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({
      topics: [{ topic: 'bullying', level: 'alert', students: 8 }],
    });
  });

  test('only the class’s current students count: one who left, or whose account is off, is not counted', async () => {
    const { service, repositories, classroom, raise, students, person } = await classOf(12);
    await raise('bullying', 7);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({
      classSize: 12,
      topics: [{ students: 7 }],
    });
    const [left = '', off = ''] = students;
    await repositories.memberships.leave(classroom.id, left);
    await person(off, 'student', false);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({
      classSize: 10,
      topics: [{ topic: 'bullying', level: 'alert', students: 5 }],
    });
  });

  test('in a class of 30, a topic needs 20% of it, 6 students: 5 is not shown at all', async () => {
    const { service, classroom, raise } = await classOf(30);
    await raise('strangers', 5);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({
      status: 'on',
      minStudents: 6,
      topics: [],
    });
    await raise('strangers', 1, 5);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({
      topics: [{ topic: 'strangers', level: 'watch', students: 6 }],
    });
  });

  test.each([
    [30, 6],
    [35, 7],
    [15, 3],
    [11, 3],
    [10, 2],
    [5, 1],
    [3, 1],
    [0, 1],
  ])('a class of %i needs %i students on a topic', (size, needed) => {
    expect(minStudentsFor(size)).toBe(needed);
  });

  test('a class of 5 shows a topic one student raised', async () => {
    const { service, classroom, raise } = await classOf(5);
    await raise('selfImage', 1);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({
      minStudents: 1,
      topics: [{ topic: 'selfImage', level: 'watch', students: 1 }],
    });
  });

  test('in a real class, a count under five shows as "at least" the class’s minimum, not 0', async () => {
    const { service, classroom, raise } = await classOf(15, { exactCounts: false });
    await raise('strangers', 4);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({
      counts: 'atLeast',
      minStudents: 3,
      topics: [{ topic: 'strangers', students: 3 }],
    });
  });

  test('one student who writes about a topic many times is one student', async () => {
    const { service, classroom, students } = await classOf(12);
    const [one] = students;
    for (let n = 0; n < 20; n++) await service.record({ playerId: one ?? '', role: 'student' }, ['bullying']);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({ topics: [] });
  });

  test('a small class shows its topics too', async () => {
    const { service, classroom, raise } = await classOf(6);
    await raise('bullying', 2);
    expect(await service.forClass(ME, classroom.id)).toMatchObject({
      status: 'on',
      classSize: 6,
      minStudents: 2,
      topics: [{ topic: 'bullying', level: 'alert', students: 2 }],
    });
  });

  test('the answer holds no student’s ID, name or digest', async () => {
    const { service, classroom, raise, students } = await classOf(10);
    await raise('selfImage', 10);
    const text = JSON.stringify(await service.forClass(ME, classroom.id));
    for (const id of students) expect(text).not.toContain(id);
    expect(text).not.toMatch(/[0-9a-f]{64}/u);
    expect(text).not.toContain('student"');
  });

  test('only the class’s owner may ask, and a class that is not hers is answered as one that does not exist', async () => {
    const { service, classroom } = await classOf(10);
    await expect(service.forClass(OTHER, classroom.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(service.forClass(ME, randomUUID())).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('what is kept', () => {
  test('while off, nothing is kept, and the owner is told it is off', async () => {
    const { service, repositories, classroom, raise } = await classOf(30, { enabled: false });
    await raise('bullying', 30);
    expect(await repositories.topicSignals.countSince(classroom.id, '2000-01-01')).toEqual([]);
    expect(await service.forClass(ME, classroom.id)).toEqual({ status: 'off' });
  });

  test('a teacher’s message is never counted', async () => {
    const { service, repositories, classroom } = await classOf(10);
    await repositories.memberships.join(classroom.id, ME);
    await service.record({ playerId: ME, role: 'teacher' }, ['bullying']);
    expect(await repositories.topicSignals.countSince(classroom.id, '2000-01-01')).toEqual([]);
  });

  test('a student is kept as a digest, never her ID', async () => {
    const { service, repositories, classroom, students } = await classOf(10);
    const [one = ''] = students;
    const noted: unknown[] = [];
    const original = repositories.topicSignals.note.bind(repositories.topicSignals);
    repositories.topicSignals.note = (signal) => {
      noted.push(signal);
      return original(signal);
    };
    await service.record({ playerId: one, role: 'student' }, ['bullying', 'bullying']);
    expect(noted).toHaveLength(1);
    expect(JSON.stringify(noted)).not.toContain(one);
    expect(noted[0]).toMatchObject({ classId: classroom.id, topic: 'bullying', digest: /^[0-9a-f]{64}$/u });
  });

  test('a student who has left the class adds nothing to it', async () => {
    const { service, repositories, classroom, students } = await classOf(10);
    const [one = ''] = students;
    await repositories.memberships.leave(classroom.id, one);
    await service.record({ playerId: one, role: 'student' }, ['bullying']);
    expect(await repositories.topicSignals.countSince(classroom.id, '2000-01-01')).toEqual([]);
  });

  test('only the last 14 days count, and marks are deleted after 30', async () => {
    let now = new Date('2026-12-01T10:00:00Z');
    const { service, repositories, classroom, raise } = await classOf(10, { now: () => now });
    await raise('bullying', 5);
    now = new Date('2026-12-14T10:00:00Z');
    expect(await service.forClass(ME, classroom.id)).toMatchObject({ topics: [{ topic: 'bullying' }] });
    now = new Date('2026-12-15T10:00:00Z');
    expect(await service.forClass(ME, classroom.id)).toMatchObject({ topics: [] });
    expect(await repositories.topicSignals.countSince(classroom.id, '2000-01-01')).toHaveLength(1);
    /* The next mark of anyone, a month later, sweeps the old ones */
    now = new Date('2027-01-02T10:00:00Z');
    await raise('sharing', 1, 5);
    expect(await repositories.topicSignals.countSince(classroom.id, '2000-01-01')).toEqual([
      { topic: 'sharing', students: 1 },
    ]);
  });
});

test('the day is Israel’s: 23:30 UTC on 22 December is already the 23rd there', () => {
  expect(dayOf(new Date('2026-12-22T23:30:00Z'))).toBe('2026-12-23');
  expect(dayOf(new Date('2026-12-23T10:00:00Z'), 13)).toBe('2026-12-10');
});
