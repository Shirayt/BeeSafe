import { DEFAULT_LANG } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { content, newUnit } from '../fixtures/content.ts';
import { ME, OTHER, setUpServices } from '../fixtures/services.ts';

const readyIds = content.units.map(({ unit }) => unit.id);

describe('list', () => {
  test('the ready-made units, then the player’s own, in the language asked for', async () => {
    const { units } = await setUpServices();
    const mine = await units.create(ME, newUnit('שלי'));
    await units.create(OTHER, newUnit('של מישהי אחרת'));
    const listed = await units.list({ playerId: ME, role: 'teacher' }, 'he');
    expect(listed.map(({ unit }) => unit.id)).toEqual([...readyIds, mine.unit.id]);
    expect(listed.filter(({ mine }) => mine)).toEqual([mine]);
  });

  test('without a language, or in one with no units, the units in the default language', async () => {
    const { units } = await setUpServices();
    const inDefault = await units.list({ playerId: ME, role: 'teacher' }, DEFAULT_LANG);
    expect(await units.list({ playerId: ME, role: 'teacher' })).toEqual(inDefault);
    expect(await units.list({ playerId: ME, role: 'teacher' }, 'en')).toEqual(inDefault);
  });

  test('ready-made fallback units stay visible alongside owned units in another language', async () => {
    const { units } = await setUpServices();
    const english = await units.create(ME, { ...newUnit('English'), lang: 'en' });
    expect(await units.list({ playerId: ME, role: 'teacher' }, 'en')).toEqual([
      ...content.units.map((record) => ({ unit: record.unit, mine: false })),
      english,
    ]);
  });

  test('in Arabic, ready-made units are translated and owned units stay in their authored language', async () => {
    const { units } = await setUpServices();
    const mine = await units.create(ME, newUnit('שלי'));
    const listed = await units.list({ playerId: ME, role: 'teacher' }, 'ar');
    expect(listed.map(({ unit }) => unit.id)).toEqual([...readyIds, mine.unit.id]);
    expect(listed.slice(0, readyIds.length).every(({ unit }) => unit.lang === 'ar')).toBe(true);
    expect(listed.at(-1)).toEqual(mine);
  });

  test('a student lists only an active assignment, with its class and deadline', async () => {
    const { units, repositories } = await setUpServices();
    const organization = await repositories.organizations.create({ name: 'School', type: 'school' });
    await repositories.accounts.save({
      playerId: OTHER,
      authUserId: OTHER,
      displayName: 'Teacher',
      role: 'teacher',
      isActive: true,
      addressForm: null,
    });
    const classroom = await repositories.classes.create({
      organizationId: organization.id,
      name: 'A',
      academicYear: null,
      ownerId: OTHER,
    });
    await repositories.memberships.join(classroom.id, ME);
    await repositories.assignments.createMany({
      classIds: [classroom.id],
      unitId: 'stranger',
      assignedBy: OTHER,
      dueAt: '2026-12-24T12:00:00.000Z',
    });
    expect(await units.list({ playerId: ME, role: 'student' })).toMatchObject([
      {
        unit: { id: 'stranger' },
        assignment: { className: 'A', dueAt: '2026-12-24T12:00:00.000Z' },
      },
    ]);
  });
});

describe('get', () => {
  test('gives a ready-made unit in the language asked for, if it has a translation', async () => {
    const { units } = await setUpServices();
    const teacher = { playerId: ME, role: 'teacher' } as const;
    expect((await units.get(teacher, 'bully', 'ar')).unit.lang).toBe('ar');
    expect((await units.get(teacher, 'bully', 'en')).unit.lang).toBe(DEFAULT_LANG);
    expect((await units.get(teacher, 'bully')).unit.lang).toBe(DEFAULT_LANG);
  });

  test('an unshared unit belongs to its creator', async () => {
    const { units } = await setUpServices();
    const theirs = await units.create(OTHER, newUnit());
    await expect(units.get({ playerId: ME, role: 'teacher' }, theirs.unit.id)).rejects.toMatchObject({
      code: 'unit_not_found',
    });
    expect(await units.get({ playerId: OTHER, role: 'teacher' }, theirs.unit.id)).toEqual(theirs);
    expect((await units.get({ playerId: ME, role: 'teacher' }, 'bully')).unit.id).toBe('bully');
  });

  test('a unit that does not exist is a 404', async () => {
    const { units } = await setUpServices();
    await expect(units.get({ playerId: ME, role: 'teacher' }, 'nope')).rejects.toMatchObject({
      status: 404,
      code: 'unit_not_found',
    });
  });

  test('students cannot open an unassigned ready-made unit, even when it is in the feed', async () => {
    const { units, feed } = await setUpServices();
    const mine = await units.create(OTHER, newUnit());
    await feed.publish(OTHER, {
      unitId: mine.unit.id,
      authorName: 'Teacher',
      authorRole: 'Teacher',
      grade: 'ו',
    });
    await expect(units.get({ playerId: ME, role: 'student' }, 'bully')).rejects.toMatchObject({
      code: 'unit_not_found',
    });
    await expect(units.get({ playerId: ME, role: 'student' }, mine.unit.id)).rejects.toMatchObject({
      code: 'unit_not_found',
    });
  });
});

describe('create', () => {
  test('saves the unit with a new ID, as the player’s, and creates the player', async () => {
    const { units, repositories } = await setUpServices();
    const created = await units.create(ME, newUnit());
    expect(created).toEqual({ unit: { ...newUnit(), id: expect.any(String) as unknown }, mine: true });
    expect(await repositories.players.findById(ME)).not.toBeNull();
  });

  test('drops the fields the site fills and the ones the template does not have', async () => {
    const { units } = await setUpServices();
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
    const { units } = await setUpServices();
    const { lang: _lang, templateVersion: _version, ...version2 } = newUnit();
    const created = await units.create(ME, { ...version2, templateVersion: 2 });
    expect(created.unit).toEqual({ ...newUnit(), id: created.unit.id });
  });

  test('a unit that does not fit the template is a 422 with every problem, and nothing is saved', async () => {
    const { units, repositories } = await setUpServices();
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
  });
});
