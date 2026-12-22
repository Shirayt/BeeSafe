import { describe, expect, test } from 'vitest';
import { ConflictError, NotFoundError, UnprocessableError } from '../../src/errors/app-error.ts';
import { LocalUnitsV5Repository } from '../../src/repositories/local/local-units-v5.repository.ts';
import { UnitsV5Service, type UnitViewerV5 } from '../../src/services/units-v5.service.ts';
import { draftV5 } from '../fixtures/units-v5.ts';
import { PLAYER_1, PLAYER_2 } from '../repositories/contracts/setup.ts';

const TEACHER: UnitViewerV5 = { playerId: PLAYER_1, role: 'teacher' };
const OTHER_TEACHER: UnitViewerV5 = { playerId: PLAYER_2, role: 'teacher' };
const STUDENT: UnitViewerV5 = { playerId: '0b1f6a1e-5c3d-4e2a-9f10-6a7b8c9d0e03', role: 'student' };

const make = () => {
  const repository = new LocalUnitsV5Repository();
  return { repository, service: new UnitsV5Service(repository) };
};

/** The local repository, with a way to say a unit is published (nothing publishes yet), and an assignment list */
class PublishingRepository extends LocalUnitsV5Repository {
  readonly published = new Set<string>();
  override async findById(id: string) {
    const record = await super.findById(id);
    return record && this.published.has(id) ? { ...record, status: 'approved' as const } : record;
  }
}

function withPublishing() {
  const repository = new PublishingRepository();
  const assigned = new Set<string>();
  const service = new UnitsV5Service(repository, {
    isAssigned: (playerId, unitId) => Promise.resolve(playerId === STUDENT.playerId && assigned.has(unitId)),
  });
  return { repository, service, assign: (id: string) => assigned.add(id) };
}

describe('UnitsV5Service.create', () => {
  test('saves a valid draft as a teacher draft that belongs to the player, with a server ID', async () => {
    const { service } = make();
    const created = await service.create(TEACHER, draftV5('feed', 'ar'));
    expect(created).toMatchObject({ createdBy: PLAYER_1, source: 'teacher', status: 'draft' });
    expect(created.unit.id).toBeTruthy();
    expect(await service.get(TEACHER, created.unit.id)).toEqual(created);
  });

  test('a student cannot create, and nothing is saved, even for a valid draft', async () => {
    const { service, repository } = make();
    const error = await service.create(STUDENT, draftV5()).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ status: 403, code: 'teacher_required' });
    expect(await repository.listByCreator(STUDENT.playerId)).toEqual([]);
    /* Refused for the role before the draft is looked at: the answer is the same for an invalid one */
    await expect(service.create(STUDENT, 'text')).rejects.toMatchObject({ status: 403 });
  });

  test('refuses a draft with a problem, as 422 invalid_unit with the problems, and saves nothing', async () => {
    const { service } = make();
    const broken = { ...draftV5(), s4: undefined };
    const error = await service.create(TEACHER, broken).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(UnprocessableError);
    expect(error).toMatchObject({ status: 422, code: 'invalid_unit' });
    expect(JSON.stringify((error as UnprocessableError).details)).toContain('s4');
    expect(await service.listMine(TEACHER)).toEqual([]);
  });

  test.each([
    ['id', 'stranger'],
    ['n', 7],
    ['demo', true],
    ['mine', true],
    ['rich', true],
    ['source', 'ready'],
    ['status', 'approved'],
  ])('refuses a draft that sets "%s"', async (field, value) => {
    const { service } = make();
    await expect(service.create(TEACHER, { ...draftV5(), [field]: value })).rejects.toMatchObject({
      status: 422,
      code: 'invalid_unit',
    });
  });

  test.each([['text'], [null], [[]], [42]])('refuses %j, which is not a unit', async (draft) => {
    await expect(make().service.create(TEACHER, draft)).rejects.toMatchObject({ code: 'invalid_unit' });
  });
});

describe('UnitsV5Service.get and listMine: who may read', () => {
  test('a teacher reads their own unit and lists only their own', async () => {
    const { service } = make();
    const mine = await service.create(TEACHER, draftV5());
    await service.create(OTHER_TEACHER, draftV5());
    expect(await service.get(TEACHER, mine.unit.id)).toEqual(mine);
    expect((await service.listMine(TEACHER)).map(({ unit }) => unit.id)).toEqual([mine.unit.id]);
  });

  test('another teacher, a ready-made unit and a missing unit are all the same 404', async () => {
    const { service } = make();
    const mine = await service.create(TEACHER, draftV5());
    for (const id of [mine.unit.id, 'stranger', 'bully', 'no-such-unit']) {
      const error = await service.get(OTHER_TEACHER, id).catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(NotFoundError);
      expect(error).toMatchObject({ status: 404, code: 'unit_not_found' });
    }
  });

  test('a student never reads a draft, even one they are assigned', async () => {
    const { service } = make();
    const draft = await service.create(TEACHER, draftV5());
    await expect(service.get(STUDENT, draft.unit.id)).rejects.toMatchObject({ status: 404 });
  });

  test('a student reads a published unit only when assigned it', async () => {
    const { service, repository, assign } = withPublishing();
    const created = await service.create(TEACHER, draftV5());
    /* A draft, assigned: no */
    assign(created.unit.id);
    await expect(service.get(STUDENT, created.unit.id)).rejects.toMatchObject({ status: 404 });
    /* Published and assigned: yes, and it is the unit as saved */
    repository.published.add(created.unit.id);
    expect((await service.get(STUDENT, created.unit.id)).unit.id).toBe(created.unit.id);
    /* Published and not assigned: no */
    const other = await service.create(TEACHER, draftV5());
    repository.published.add(other.unit.id);
    await expect(service.get(STUDENT, other.unit.id)).rejects.toMatchObject({ status: 404 });
  });

  test('a student cannot list units, and cannot create or edit', async () => {
    const { service } = make();
    await expect(service.listMine(STUDENT)).rejects.toMatchObject({ status: 403, code: 'teacher_required' });
    const mine = await service.create(TEACHER, draftV5());
    await expect(service.update(STUDENT, mine.unit.id, draftV5(), mine.revision)).rejects.toMatchObject({
      status: 403,
      code: 'teacher_required',
    });
  });
});

describe('UnitsV5Service.update: editing', () => {
  test('a published unit cannot be edited, even by its owner with the right revision: 409 unit_published', async () => {
    const { service, repository } = withPublishing();
    const created = await service.create(TEACHER, draftV5());
    repository.published.add(created.unit.id);
    const error = await service
      .update(TEACHER, created.unit.id, draftV5('bully', 'he', 'x'), created.revision)
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConflictError);
    expect(error).toMatchObject({ status: 409, code: 'unit_published' });
    repository.published.clear();
    expect((await service.get(TEACHER, created.unit.id)).unit.title).toBe(draftV5().title);
  });

  test('a teacher edits their own draft, and it keeps its ID, owner, source, status, creation time and language', async () => {
    const { service } = make();
    const created = await service.create(TEACHER, draftV5());
    const updated = await service.update(
      TEACHER,
      created.unit.id,
      draftV5('bully', 'he', 'שם חדש'),
      created.revision,
    );
    expect(updated.unit.title).toBe('שם חדש');
    expect(updated).toMatchObject({
      createdBy: PLAYER_1,
      createdAt: created.createdAt,
      source: 'teacher',
      status: 'draft',
      unit: { id: created.unit.id, lang: 'he' },
    });
    expect(updated.revision).not.toBe(created.revision);
    expect(await service.get(TEACHER, created.unit.id)).toEqual(updated);
  });

  test('another teacher cannot edit it, nor a ready-made unit, and nothing changes', async () => {
    const { service } = make();
    const created = await service.create(TEACHER, draftV5());
    await expect(
      service.update(OTHER_TEACHER, created.unit.id, draftV5('feed'), created.revision),
    ).rejects.toMatchObject({
      status: 404,
      code: 'unit_not_found',
    });
    await expect(service.update(TEACHER, 'stranger', draftV5('feed'), '1')).rejects.toMatchObject({
      status: 404,
    });
    expect(await service.get(TEACHER, created.unit.id)).toEqual(created);
  });

  test('every edit is checked: an invalid draft, or one with the site’s fields, is a 422 and changes nothing', async () => {
    const { service } = make();
    const created = await service.create(TEACHER, draftV5());
    for (const bad of [
      { ...draftV5(), s4: undefined },
      { ...draftV5(), id: 'stranger' },
      { ...draftV5(), n: 1 },
      'text',
    ])
      await expect(service.update(TEACHER, created.unit.id, bad, created.revision)).rejects.toMatchObject({
        status: 422,
        code: 'invalid_unit',
      });
    expect(await service.get(TEACHER, created.unit.id)).toEqual(created);
  });

  test('the language cannot change in an edit', async () => {
    const { service } = make();
    const created = await service.create(TEACHER, draftV5());
    const error = await service
      .update(TEACHER, created.unit.id, draftV5('bully', 'ar'), created.revision)
      .catch((caught: unknown) => caught);
    expect(error).toMatchObject({ status: 422, code: 'invalid_unit' });
    expect(JSON.stringify((error as UnprocessableError).details)).toContain('"path":"lang"');
  });

  test('an edit from an old revision is a 409 unit_changed, and the newer save is kept', async () => {
    const { service } = make();
    const created = await service.create(TEACHER, draftV5());
    await service.update(
      TEACHER,
      created.unit.id,
      draftV5('bully', 'he', 'מהלשונית הראשונה'),
      created.revision,
    );
    const error = await service
      .update(TEACHER, created.unit.id, draftV5('bully', 'he', 'מהלשונית השנייה'), created.revision)
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConflictError);
    expect(error).toMatchObject({ status: 409, code: 'unit_changed' });
    expect((await service.get(TEACHER, created.unit.id)).unit.title).toBe('מהלשונית הראשונה');
  });

  test('two editors saving from the same revision at once: one wins, the other gets 409', async () => {
    const { service } = make();
    const created = await service.create(TEACHER, draftV5());
    const results = await Promise.allSettled(
      ['א', 'ב'].map((title) =>
        service.update(TEACHER, created.unit.id, draftV5('bully', 'he', title), created.revision),
      ),
    );
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    const lost = results.find(({ status }) => status === 'rejected');
    expect(lost).toMatchObject({ reason: { status: 409, code: 'unit_changed' } });
  });
});
