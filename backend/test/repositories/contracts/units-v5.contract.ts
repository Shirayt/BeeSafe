import { parseUnitV5 } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import type { UnitRecordV5, UnitsV5Repository } from '../../../src/repositories/units-v5.repository.ts';
import { draftV5 } from '../../fixtures/units-v5.ts';
import { ISO_DATE_TIME, PLAYER_1, PLAYER_2 } from './setup.ts';

export function unitsV5RepositoryContract(setUp: () => Promise<UnitsV5Repository>): void {
  describe('UnitsV5Repository', () => {
    test('create gives the unit a new ID, written in the unit too, and starts it as a draft of its source', async () => {
      const units = await setUp();
      const created = await units.create({ unit: draftV5(), createdBy: PLAYER_1, source: 'teacher' });
      expect(created).toEqual({
        unit: { ...draftV5(), id: created.unit.id },
        createdBy: PLAYER_1,
        createdAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
        updatedAt: created.createdAt,
        revision: expect.any(String) as unknown,
        source: 'teacher',
        status: 'draft',
      });
      expect(created.unit.id).toBeTruthy();
      expect(parseUnitV5(created.unit).ok).toBe(true);
      const other = await units.create({ unit: draftV5(), createdBy: PLAYER_1, source: 'ai' });
      expect(other.unit.id).not.toBe(created.unit.id);
      expect(other.source).toBe('ai');
      /* The ID is the server's: none of the production IDs can be taken by a draft */
      expect(['stranger', 'bully', 'share', 'feed']).not.toContain(created.unit.id);
    });

    test('finds what was saved, whole, in every one of the eight production documents', async () => {
      const units = await setUp();
      for (const id of ['stranger', 'bully', 'share', 'feed']) {
        for (const lang of ['he', 'ar'] as const) {
          const created = await units.create({
            unit: draftV5(id, lang),
            createdBy: PLAYER_1,
            source: 'teacher',
          });
          expect(await units.findById(created.unit.id)).toEqual(created);
          expect(created.unit).toEqual({ ...draftV5(id, lang), id: created.unit.id });
        }
      }
    });

    test('gives null for an ID that does not exist, or a ready-made unit', async () => {
      const units = await setUp();
      expect(await units.findById('no-such-unit')).toBeNull();
      expect(await units.findById('stranger')).toBeNull();
    });

    test('keeps who made it, per unit', async () => {
      const units = await setUp();
      const mine = await units.create({ unit: draftV5(), createdBy: PLAYER_1, source: 'teacher' });
      const theirs = await units.create({ unit: draftV5(), createdBy: PLAYER_2, source: 'teacher' });
      expect((await units.findById(mine.unit.id))?.createdBy).toBe(PLAYER_1);
      expect((await units.findById(theirs.unit.id))?.createdBy).toBe(PLAYER_2);
    });

    test('gives copies: changing what it returned, or what it was given, changes nothing stored', async () => {
      const units = await setUp();
      const draft = draftV5();
      const created = await units.create({ unit: draft, createdBy: PLAYER_1, source: 'teacher' });
      draft.title = 'changed';
      created.unit.title = 'changed';
      const found = await units.findById(created.unit.id);
      expect(found?.unit.title).toBe(draftV5().title);
      if (found) found.unit.s1.lesson = 'changed';
      expect((await units.findById(created.unit.id))?.unit.s1.lesson).toBe(draftV5().s1.lesson);
    });

    describe('editing', () => {
      const saved = async (units: UnitsV5Repository, createdBy = PLAYER_1) =>
        units.create({ unit: draftV5(), createdBy, source: 'teacher' });
      const expectedOf = ({ revision, status }: UnitRecordV5) => ({ revision, status });

      test('update replaces the content, and keeps the ID, owner, source, status and creation time', async () => {
        const units = await setUp();
        const created = await saved(units);
        const updated = await units.update(created.unit.id, {
          unit: draftV5('bully', 'he', 'כותרת חדשה'),
          expected: expectedOf(created),
        });
        expect(updated).toMatchObject({
          unit: { ...draftV5('bully', 'he', 'כותרת חדשה'), id: created.unit.id },
          createdBy: PLAYER_1,
          createdAt: created.createdAt,
          source: 'teacher',
          status: 'draft',
        });
        expect(updated?.revision).not.toBe(created.revision);
        expect(await units.findById(created.unit.id)).toEqual(updated);
      });

      test('every edit gives a new revision, and the new one is the one to edit from', async () => {
        const units = await setUp();
        const created = await saved(units);
        const first = await units.update(created.unit.id, {
          unit: draftV5('bully', 'he', 'א'),
          expected: expectedOf(created),
        });
        const second = await units.update(created.unit.id, {
          unit: draftV5('bully', 'he', 'ב'),
          expected: expectedOf(first ?? created),
        });
        expect(new Set([created.revision, first?.revision, second?.revision]).size).toBe(3);
        expect((await units.findById(created.unit.id))?.unit.title).toBe('ב');
      });

      test('an edit from a revision that is no longer current writes nothing', async () => {
        const units = await setUp();
        const created = await saved(units);
        await units.update(created.unit.id, {
          unit: draftV5('bully', 'he', 'ראשון'),
          expected: expectedOf(created),
        });
        const stale = await units.update(created.unit.id, {
          unit: draftV5('bully', 'he', 'מיושן'),
          expected: expectedOf(created),
        });
        expect(stale).toBeNull();
        expect((await units.findById(created.unit.id))?.unit.title).toBe('ראשון');
      });

      test('of two edits from the same revision at the same time, exactly one is saved', async () => {
        const units = await setUp();
        const created = await saved(units);
        const results = await Promise.all(
          ['א', 'ב', 'ג'].map((title) =>
            units.update(created.unit.id, {
              unit: draftV5('bully', 'he', title),
              expected: expectedOf(created),
            }),
          ),
        );
        expect(results.filter((result) => result !== null)).toHaveLength(1);
        const winner = results.find((result) => result !== null);
        expect((await units.findById(created.unit.id))?.unit.title).toBe(winner?.unit.title);
      });

      test('an edit that expects a different status, a unit that is not there, or another language, writes nothing', async () => {
        const units = await setUp();
        const created = await saved(units);
        const expected = expectedOf(created);
        expect(
          await units.update(created.unit.id, {
            unit: draftV5(),
            expected: { ...expected, status: 'approved' },
          }),
        ).toBeNull();
        expect(await units.update('no-such-unit', { unit: draftV5(), expected })).toBeNull();
        expect(await units.update(created.unit.id, { unit: draftV5('bully', 'ar'), expected })).toBeNull();
        expect(await units.findById(created.unit.id)).toEqual(created);
      });

      test('gives copies on update too', async () => {
        const units = await setUp();
        const created = await saved(units);
        const draft = draftV5('bully', 'he', 'שונה');
        const updated = await units.update(created.unit.id, { unit: draft, expected: expectedOf(created) });
        draft.title = 'changed after';
        if (updated) updated.unit.title = 'changed after';
        expect((await units.findById(created.unit.id))?.unit.title).toBe('שונה');
      });

      test('listByCreator gives only that player’s units, in the order they were saved', async () => {
        const units = await setUp();
        const first = await saved(units);
        await saved(units, PLAYER_2);
        const second = await saved(units);
        expect(await units.listByCreator(PLAYER_1)).toEqual([first, second]);
        expect(await units.listByCreator(PLAYER_2)).toHaveLength(1);
        expect(await units.listByCreator('0b1f6a1e-5c3d-4e2a-9f10-6a7b8c9d0e99')).toEqual([]);
      });
    });

    /* Section 20 of docs/phone-catalog.md: a teacher publishes a draft so it can be assigned to their classes */
    describe('publishing', () => {
      const saved = async (units: UnitsV5Repository) =>
        units.create({ unit: draftV5(), createdBy: PLAYER_1, source: 'teacher' });
      /* PGlite's clock ticks in milliseconds: the revision is a time, so a write is always in a later one */
      const tick = () => new Promise((resolve) => setTimeout(resolve, 3));

      test('a draft becomes approved with a new revision, and keeps its content, owner, source and creation time', async () => {
        const units = await setUp();
        const created = await saved(units);
        await tick();
        const published = await units.publish(created.unit.id, { revision: created.revision });
        expect(published).toEqual({
          ...created,
          status: 'approved',
          updatedAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
          revision: expect.any(String) as unknown,
        });
        expect(published?.revision).not.toBe(created.revision);
        expect(await units.findById(created.unit.id)).toEqual(published);
      });

      test('from a revision that is no longer current, or a unit already published or not there, nothing is written', async () => {
        const units = await setUp();
        const created = await saved(units);
        await tick();
        const edited = await units.update(created.unit.id, {
          unit: draftV5('bully', 'he', 'נערך'),
          expected: { revision: created.revision, status: 'draft' },
        });
        expect(await units.publish(created.unit.id, { revision: created.revision })).toBeNull();
        expect(await units.findById(created.unit.id)).toEqual(edited);
        if (!edited) throw new Error('not edited');
        await tick();
        const published = await units.publish(created.unit.id, { revision: edited.revision });
        expect(published?.status).toBe('approved');
        if (!published) throw new Error('not published');
        expect(await units.publish(created.unit.id, { revision: published.revision })).toBeNull();
        expect(await units.publish('no-such-unit', { revision: created.revision })).toBeNull();
        expect(await units.publish('stranger', { revision: created.revision })).toBeNull();
      });

      test('a published unit is read-only: an edit from any revision writes nothing', async () => {
        const units = await setUp();
        const created = await saved(units);
        await tick();
        const published = await units.publish(created.unit.id, { revision: created.revision });
        if (!published) throw new Error('not published');
        for (const expected of [
          { revision: created.revision, status: 'draft' as const },
          { revision: published.revision, status: 'draft' as const },
        ])
          expect(
            await units.update(created.unit.id, { unit: draftV5('bully', 'he', 'אחרי'), expected }),
          ).toBeNull();
        expect(await units.findById(created.unit.id)).toEqual(published);
      });

      test('an edit and a publish from the same revision at the same time: exactly one succeeds', async () => {
        const units = await setUp();
        const created = await saved(units);
        await tick();
        const [edited, published] = await Promise.all([
          units.update(created.unit.id, {
            unit: draftV5('bully', 'he', 'במקביל'),
            expected: { revision: created.revision, status: 'draft' },
          }),
          units.publish(created.unit.id, { revision: created.revision }),
        ]);
        expect([edited, published].filter((result) => result !== null)).toHaveLength(1);
        const now = await units.findById(created.unit.id);
        if (published) expect(now).toEqual({ ...published });
        else expect(now).toEqual(edited);
      });
    });
  });
}
