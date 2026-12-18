import { describe, expect, test } from 'vitest';
import { content, newUnit } from '../../fixtures/content.ts';
import { ISO_DATE_TIME, PLAYER_1, PLAYER_2, type SetUp } from './setup.ts';

export function unitsRepositoryContract(setUp: SetUp): void {
  describe('UnitsRepository', () => {
    test('lists the ready-made units first, in their content order, with no author', async () => {
      const { units } = await setUp();
      const listed = await units.listForPlayer(PLAYER_1);
      expect(listed).toEqual(content.units);
      expect(listed.every(({ createdBy, createdAt }) => createdBy === null && createdAt === null)).toBe(true);
    });

    test('finds a unit by its ID, ready-made or saved, and gives null for an ID that does not exist', async () => {
      const { units } = await setUp();
      const ready = content.units[0];
      expect(await units.findById(ready?.unit.id ?? '')).toEqual(ready);
      const created = await units.create({ unit: newUnit(), createdBy: PLAYER_1 });
      expect(await units.findById(created.unit.id)).toEqual(created);
      expect(await units.findById('no-such-unit')).toBeNull();
    });

    test('create gives the unit a new ID, written in the unit too, and the time it was saved', async () => {
      const { units } = await setUp();
      const created = await units.create({ unit: newUnit(), createdBy: PLAYER_1 });
      expect(created).toEqual({
        unit: { ...newUnit(), id: created.unit.id },
        createdBy: PLAYER_1,
        createdAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
      });
      const other = await units.create({ unit: newUnit(), createdBy: PLAYER_1 });
      expect(other.unit.id).not.toBe(created.unit.id);
      expect(content.units.map(({ unit }) => unit.id)).not.toContain(created.unit.id);
    });

    test('lists the player’s saved units after the ready-made ones, in the order they were saved', async () => {
      const { units } = await setUp();
      const first = await units.create({ unit: newUnit('ראשונה'), createdBy: PLAYER_1 });
      const others = await units.create({ unit: newUnit('של אחרת'), createdBy: PLAYER_2 });
      const second = await units.create({ unit: newUnit('שנייה'), createdBy: PLAYER_1 });
      expect(await units.listForPlayer(PLAYER_1)).toEqual([...content.units, first, second]);
      expect(await units.listForPlayer(PLAYER_2)).toEqual([...content.units, others]);
    });

    test('gives copies: changing what it returned, or what it was given, changes nothing stored', async () => {
      const { units } = await setUp();
      const unit = newUnit();
      const created = await units.create({ unit, createdBy: PLAYER_1 });
      unit.title = 'changed';
      created.unit.title = 'changed';
      const [ready] = await units.listForPlayer(PLAYER_1);
      if (ready) ready.unit.title = 'changed';
      expect((await units.findById(created.unit.id))?.unit.title).toBe(newUnit().title);
      expect(await units.listForPlayer(PLAYER_1)).toEqual([
        ...content.units,
        { ...created, unit: { ...created.unit, title: newUnit().title } },
      ]);
    });
    test('in a language with a translation, a ready-made unit comes translated, with the same ID', async () => {
      const { units } = await setUp();
      const arabic = content.unitTranslations.filter(({ unit }) => unit.lang === 'ar');
      expect(arabic.length).toBeGreaterThan(0);
      expect(await units.listForPlayer(PLAYER_1, 'ar')).toEqual(arabic);
      const [first] = arabic;
      expect(await units.findById(first?.unit.id ?? '', 'ar')).toEqual(first);
    });

    test('in a language with no translation, or none asked, a unit comes in the language it was written in', async () => {
      const { units } = await setUp();
      expect(await units.listForPlayer(PLAYER_1, 'en')).toEqual(content.units);
      const created = await units.create({ unit: newUnit(), createdBy: PLAYER_1 });
      expect(await units.findById(created.unit.id, 'ar')).toEqual(created);
      expect(await units.findById(content.units[0]?.unit.id ?? '', 'he')).toEqual(content.units[0]);
    });

    test('requesting a translated catalog keeps the player’s owned units in their authored language', async () => {
      const { units } = await setUp();
      const created = await units.create({ unit: newUnit('שלי'), createdBy: PLAYER_1 });
      const arabic = content.unitTranslations.filter(({ unit }) => unit.lang === 'ar');
      expect(await units.listForPlayer(PLAYER_1, 'ar')).toEqual([...arabic, created]);
    });
  });
}
