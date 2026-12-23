import { describe, expect, test } from 'vitest';
import { PLAYER_1, type SetUp } from './setup.ts';

/* Digests as the service makes them: 32 bytes, in hex */
const digest = (n: number): string => n.toString(16).padStart(64, '0');

export function topicSignalsContract(setUp: SetUp): void {
  async function fixture() {
    const repos = await setUp();
    await repos.players.findOrCreate(PLAYER_1);
    await repos.accounts.save({
      playerId: PLAYER_1,
      authUserId: PLAYER_1,
      displayName: 'Teacher',
      role: 'teacher',
      isActive: true,
      addressForm: null,
    });
    const org = await repos.organizations.create({ name: 'QueenB', type: 'program' });
    const make = (name: string) =>
      repos.classes.create({ organizationId: org.id, name, academicYear: null, ownerId: PLAYER_1 });
    return { signals: repos.topicSignals, a: await make('A'), b: await make('B') };
  }

  describe('TopicSignalsRepository', () => {
    test('a class with no marks counts nothing', async () => {
      const { signals, a } = await fixture();
      expect(await signals.countSince(a.id, '2026-12-01')).toEqual([]);
    });

    test('counts different students per topic, a student once however often she is noted', async () => {
      const { signals, a } = await fixture();
      await signals.note({ classId: a.id, topic: 'bullying', digest: digest(1), day: '2026-12-20' });
      await signals.note({ classId: a.id, topic: 'bullying', digest: digest(1), day: '2026-12-21' });
      await signals.note({ classId: a.id, topic: 'bullying', digest: digest(2), day: '2026-12-21' });
      await signals.note({ classId: a.id, topic: 'sharing', digest: digest(1), day: '2026-12-21' });
      const counts = await signals.countSince(a.id, '2026-12-01');
      expect(counts).toEqual(
        expect.arrayContaining([
          { topic: 'bullying', students: 2 },
          { topic: 'sharing', students: 1 },
        ]),
      );
      expect(counts).toHaveLength(2);
    });

    test('counts only the class asked about', async () => {
      const { signals, a, b } = await fixture();
      await signals.note({ classId: a.id, topic: 'bullying', digest: digest(1), day: '2026-12-21' });
      await signals.note({ classId: b.id, topic: 'bullying', digest: digest(2), day: '2026-12-21' });
      expect(await signals.countSince(a.id, '2026-12-01')).toEqual([{ topic: 'bullying', students: 1 }]);
    });

    test('a mark counts from its latest day: an older day never moves it back', async () => {
      const { signals, a } = await fixture();
      await signals.note({ classId: a.id, topic: 'strangers', digest: digest(1), day: '2026-12-21' });
      await signals.note({ classId: a.id, topic: 'strangers', digest: digest(1), day: '2026-12-01' });
      expect(await signals.countSince(a.id, '2026-12-21')).toEqual([{ topic: 'strangers', students: 1 }]);
      expect(await signals.countSince(a.id, '2026-12-22')).toEqual([]);
    });

    test('listSince gives each mark of the class since the day once, with its digest as the service made it', async () => {
      const { signals, a, b } = await fixture();
      await signals.note({ classId: a.id, topic: 'bullying', digest: digest(1), day: '2026-12-20' });
      await signals.note({ classId: a.id, topic: 'bullying', digest: digest(1), day: '2026-12-21' });
      await signals.note({ classId: a.id, topic: 'sharing', digest: digest(2), day: '2026-12-21' });
      await signals.note({ classId: a.id, topic: 'strangers', digest: digest(3), day: '2026-11-01' });
      await signals.note({ classId: b.id, topic: 'bullying', digest: digest(4), day: '2026-12-21' });
      const marks = await signals.listSince(a.id, '2026-12-01');
      expect(marks).toEqual(
        expect.arrayContaining([
          { topic: 'bullying', digest: digest(1) },
          { topic: 'sharing', digest: digest(2) },
        ]),
      );
      expect(marks).toHaveLength(2);
    });

    test('forgetBefore deletes the marks older than the day, and says how many', async () => {
      const { signals, a } = await fixture();
      await signals.note({ classId: a.id, topic: 'bullying', digest: digest(1), day: '2026-11-01' });
      await signals.note({ classId: a.id, topic: 'bullying', digest: digest(2), day: '2026-12-21' });
      expect(await signals.forgetBefore('2026-12-01')).toBe(1);
      expect(await signals.countSince(a.id, '2026-01-01')).toEqual([{ topic: 'bullying', students: 1 }]);
      expect(await signals.forgetBefore('2026-12-01')).toBe(0);
    });
  });
}
