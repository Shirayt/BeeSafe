import { DEFAULT_LANG } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { content, newUnit } from '../fixtures/content.ts';
import { ME, OTHER, setUpServices } from '../fixtures/services.ts';

const readyIds = content.units.map(({ unit }) => unit.id);

describe('list', () => {
  test('the ready-made units, then the player’s own, in the language asked for', async () => {
    const { units } = setUpServices();
    const mine = await units.create(ME, newUnit('שלי'));
    await units.create(OTHER, newUnit('של מישהי אחרת'));
    const listed = await units.list(ME, 'he');
    expect(listed.map(({ unit }) => unit.id)).toEqual([...readyIds, mine.unit.id]);
    expect(listed.filter(({ mine }) => mine)).toEqual([mine]);
  });

  test('without a language, or in one with no units, the units in the default language', async () => {
    const { units } = setUpServices();
    const inDefault = await units.list(ME, DEFAULT_LANG);
    expect(await units.list(ME)).toEqual(inDefault);
    expect(await units.list(ME, 'en')).toEqual(inDefault);
  });

  test('a language with units of its own shows only those', async () => {
    const { units } = setUpServices();
    const english = await units.create(ME, { ...newUnit('English'), lang: 'en' });
    expect(await units.list(ME, 'en')).toEqual([english]);
  });
});

describe('get', () => {
  test('any unit by its ID, also one another player made, which is not mine', async () => {
    const { units } = setUpServices();
    const theirs = await units.create(OTHER, newUnit());
    expect(await units.get(ME, theirs.unit.id)).toEqual({ ...theirs, mine: false });
    expect((await units.get(ME, 'bully')).unit.id).toBe('bully');
  });

  test('a unit that does not exist is a 404', async () => {
    const { units } = setUpServices();
    await expect(units.get(ME, 'nope')).rejects.toMatchObject({ status: 404, code: 'unit_not_found' });
  });
});

describe('create', () => {
  test('saves the unit with a new ID, as the player’s, and creates the player', async () => {
    const { units, repositories } = setUpServices();
    const created = await units.create(ME, newUnit());
    expect(created).toEqual({ unit: { ...newUnit(), id: expect.any(String) as unknown }, mine: true });
    expect(await repositories.players.findById(ME)).not.toBeNull();
  });

  test('drops the fields the site fills and the ones the template does not have', async () => {
    const { units } = setUpServices();
    const created = await units.create(ME, {
      ...newUnit(),
      id: 'mine-now',
      mine: 1,
      demo: true,
      n: 9,
      extra: 'x',
    });
    expect(created.unit).toEqual({ ...newUnit(), id: created.unit.id });
    expect(created.unit.id).not.toBe('mine-now');
  });

  test('upgrades a unit written in an older template', async () => {
    const { units } = setUpServices();
    const { lang: _lang, templateVersion: _version, ...version2 } = newUnit();
    const created = await units.create(ME, { ...version2, templateVersion: 2 });
    expect(created.unit).toEqual({ ...newUnit(), id: created.unit.id });
  });

  test('a unit that does not fit the template is a 422 with every problem, and nothing is saved', async () => {
    const { units, repositories } = setUpServices();
    const { title: _title, ...noTitle } = newUnit();
    await expect(units.create(ME, { ...noTitle, summary: ' ' })).rejects.toMatchObject({
      status: 422,
      code: 'invalid_unit',
      details: [
        { path: 'title', code: 'missing-text', params: {} },
        { path: 'summary', code: 'missing-text', params: {} },
      ],
    });
    expect(await repositories.units.listForPlayer(ME)).toEqual(content.units);
    expect(await repositories.players.findById(ME)).toBeNull();
  });
});
