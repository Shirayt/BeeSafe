import { testCatalog } from '../../fixtures/services.ts';
import { LocalUnitsV5Repository } from '../../../src/repositories/local/local-units-v5.repository.ts';
import { describe, expect, test } from 'vitest';
import { DuplicateAssignmentError, DuplicateMembershipError } from '../../../src/repositories/education.ts';
import { ClassAssignmentsService } from '../../../src/services/class-assignments.service.ts';
import { PLAYER_1, PLAYER_2, type SetUp } from './setup.ts';

/* Owns the fixture's classes. A player of its own, since the tests change the accounts of the other two */
const OWNER = 'a02da1ba-09fd-4da3-99e1-f84cd2de0009';

export function educationContract(setUp: SetUp) {
  async function fixture() {
    const repos = await setUp();
    for (const id of [PLAYER_1, PLAYER_2, OWNER]) await repos.players.findOrCreate(id);
    /** Makes the player a teacher, as an owner must be */
    const teacher = (playerId: string) =>
      repos.accounts.save({
        playerId,
        authUserId: playerId,
        displayName: 'Teacher',
        role: 'teacher',
        isActive: true,
        addressForm: null,
      });
    await teacher(OWNER);
    const org = await repos.organizations.create({ name: 'QueenB', type: 'program' });
    const make = (name: string, ownerId = OWNER) =>
      repos.classes.create({ organizationId: org.id, name, academicYear: null, ownerId });
    const a = await make('A');
    const b = await make('B');
    const batch = { unitId: 'stranger', assignedBy: PLAYER_1, dueAt: null };
    return { ...repos, org, a, b, batch, teacher, make };
  }
  describe('accounts and education', () => {
    test('class progress counts zero scores and omits inactive students and assignments', async () => {
      const repos = await fixture();
      const {
        batch,
        org,
        accounts,
        assignments,
        memberships,
        organizations,
        players,
        scores,
        make,
        teacher,
      } = repos;
      await teacher(PLAYER_1);
      const a = await make('Progress', PLAYER_1);
      const b = await make('Elsewhere');
      const disabled = 'a02da1ba-09fd-4da3-99e1-f84cd2de0001';
      const departed = 'a02da1ba-09fd-4da3-99e1-f84cd2de0002';
      const outsider = 'a02da1ba-09fd-4da3-99e1-f84cd2de0003';
      for (const [playerId, displayName, role, isActive] of [
        [PLAYER_1, 'Teacher', 'teacher', true],
        [PLAYER_2, 'Student', 'student', true],
        [disabled, 'Disabled', 'student', false],
        [departed, 'Departed', 'student', true],
        [outsider, 'Other teacher', 'teacher', true],
      ] as const) {
        await players.findOrCreate(playerId);
        await accounts.save({
          playerId,
          authUserId: playerId,
          displayName,
          role,
          isActive,
          addressForm: null,
        });
        await memberships.join(playerId === outsider ? b.id : a.id, playerId);
      }
      await memberships.leave(a.id, departed);
      const service = new ClassAssignmentsService(repos, testCatalog(repos, new LocalUnitsV5Repository()));
      expect(await service.progress(PLAYER_1, a.id)).toEqual({ units: [] });
      await assignments.createMany({ ...batch, classIds: [a.id] });
      await assignments.createMany({ ...batch, classIds: [a.id], unitId: 'bully' });
      const [archived] = await assignments.createMany({ ...batch, classIds: [a.id], unitId: 'feed' });
      if (!archived) throw new Error('Missing assignment fixture');
      await assignments.archive(archived.id);
      for (const stage of [1, 2, 3, 4] as const) {
        await scores.saveBest({ playerId: PLAYER_2, unitId: 'stranger', stage, bestXp: 0 });
      }
      await scores.saveBest({ playerId: PLAYER_2, unitId: 'bully', stage: 4, bestXp: 90 });
      await scores.saveBest({ playerId: PLAYER_1, unitId: 'stranger', stage: 1, bestXp: 90 });
      await scores.saveBest({ playerId: PLAYER_2, unitId: 'feed', stage: 1, bestXp: 90 });
      await players.update(PLAYER_2, { lastVisit: '2026-12-18' });
      const result = await service.progress(PLAYER_1, a.id);
      expect(result.units).toHaveLength(2);
      /* The teacher owns the class and has a membership row in it, and is not among the students */
      const student = { name: 'Student', lastVisit: '2026-12-18' };
      expect(result.units).toEqual(
        expect.arrayContaining([
          {
            unitId: 'stranger',
            students: [{ ...student, stagesCompleted: 4, stages: [1, 2, 3, 4], done: true }],
          },
          { unitId: 'bully', students: [{ ...student, stagesCompleted: 1, stages: [4], done: false }] },
        ]),
      );
      await expect(service.progress(outsider, a.id)).rejects.toMatchObject({
        code: 'class_not_found',
        status: 404,
      });
      await memberships.leave(a.id, PLAYER_2);
      expect((await service.progress(PLAYER_1, a.id)).units.every((unit) => unit.students.length === 0)).toBe(
        true,
      );
      await organizations.deactivate(org.id);
      await expect(service.progress(PLAYER_1, a.id)).rejects.toMatchObject({
        code: 'class_not_found',
        status: 404,
      });
    });
    test('the roster has each current member once, with her account and her last visit', async () => {
      const { accounts, memberships, players, a, b } = await fixture();
      await accounts.save({
        playerId: PLAYER_1,
        authUserId: PLAYER_1,
        displayName: 'Visited',
        role: 'student',
        isActive: true,
        addressForm: null,
      });
      await players.update(PLAYER_1, { lastVisit: '2026-12-01' });
      await memberships.join(a.id, PLAYER_1);
      await memberships.join(a.id, PLAYER_2);
      await memberships.join(b.id, OWNER);
      await memberships.join(a.id, OWNER);
      await memberships.leave(a.id, OWNER);
      const roster = await memberships.listRoster(a.id);
      expect(roster).toHaveLength(2);
      expect(roster).toEqual(
        expect.arrayContaining([
          {
            playerId: PLAYER_1,
            displayName: 'Visited',
            role: 'student',
            isActive: true,
            lastVisit: '2026-12-01',
          },
          { playerId: PLAYER_2, displayName: null, role: null, isActive: false, lastVisit: null },
        ]),
      );
      expect(await memberships.listRoster('abc')).toEqual([]);
    });
    test('malformed IDs behave like absent records and leave active memberships intact', async () => {
      const { accounts, organizations, classes, memberships, assignments, a } = await fixture();
      const member = await memberships.join(a.id, PLAYER_1);
      const invalid = 'abc';
      expect(await accounts.find(invalid)).toBeNull();
      expect(await accounts.setAddressForm(invalid, 'neutral')).toBeNull();
      expect(await organizations.find(invalid)).toBeNull();
      expect(await organizations.deactivate(invalid)).toBeNull();
      expect(await classes.find(invalid)).toBeNull();
      expect(await classes.archive(invalid)).toBeNull();
      expect(await memberships.leave(invalid, PLAYER_1)).toBeNull();
      expect(await memberships.leave(a.id, invalid)).toBeNull();
      expect(await memberships.listByClass(invalid)).toEqual([]);
      expect(await memberships.listByPlayer(invalid)).toEqual([]);
      expect(await assignments.listByClass(invalid)).toEqual([]);
      expect(await assignments.listActiveByStudent(invalid)).toEqual([]);
      expect(await assignments.archive(invalid)).toBeNull();
      expect(await memberships.listByClass(a.id)).toEqual([member]);
    });
    test('an address preference edit cannot undo a concurrent administrative change', async () => {
      const { accounts } = await fixture();
      const original = await accounts.save({
        playerId: PLAYER_1,
        authUserId: PLAYER_2,
        role: 'teacher',
        displayName: 'Original',
        isActive: true,
        addressForm: null,
      });
      const disabled = await accounts.save({
        ...original,
        isActive: false,
        displayName: 'Updated',
        role: 'student',
      });
      const updated = await accounts.setAddressForm(original.playerId, 'feminine');
      expect(updated).toEqual({
        ...disabled,
        addressForm: 'feminine',
        updatedAt: expect.any(String) as unknown,
      });
      expect(await accounts.find(original.playerId)).toEqual(updated);
    });
    test('concurrent joins leave one membership and one typed conflict', async () => {
      const { memberships, a } = await fixture();
      const join = () => memberships.join(a.id, PLAYER_1);
      const results = await Promise.allSettled([join(), join()]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(results.find((r) => r.status === 'rejected')?.reason).toBeInstanceOf(DuplicateMembershipError);
      expect(await memberships.listByClass(a.id)).toHaveLength(1);
    });
    test('queued writes snapshot their arguments and return detached records', async () => {
      const { organizations, assignments, a, b, batch } = await fixture();
      const input = { name: 'Original', type: 'school' as const };
      const pending = organizations.create(input);
      input.name = 'Changed';
      const organization = await pending;
      expect(organization.name).toBe('Original');
      organization.name = 'Edited';
      expect((await organizations.find(organization.id))?.name).toBe('Original');
      const classIds = [a.id];
      const saving = assignments.createMany({ ...batch, classIds });
      classIds.push(b.id);
      expect(await saving).toHaveLength(1);
      expect(await assignments.listByClass(b.id)).toEqual([]);
    });
    test('only canonical digests can resolve an identity', async () => {
      const { identities } = await fixture();
      const digest = 'ab'.repeat(32);
      await identities.create({
        playerId: PLAYER_1,
        identifierDigest: digest,
        authAlias: 'demo@example.invalid',
        keyVersion: 1,
      });
      for (const invalid of ['bad', digest.toUpperCase(), digest + ' ']) {
        expect(await identities.findByDigest(invalid)).toBeNull();
      }
    });
    test('deadlines require a valid instant and are returned in UTC', async () => {
      const { assignments, a, batch } = await fixture();
      const create = (dueAt: string) => assignments.createMany({ ...batch, classIds: [a.id], dueAt });
      for (const invalid of ['2026-12-24', '2026-02-30T12:00:00Z', '2026-12-24T14:00:00']) {
        await expect(create(invalid)).rejects.toThrow();
      }
      const [created] = await create('2026-12-24T14:00:00+02:00');
      expect(created?.dueAt).toBe('2026-12-24T12:00:00.000Z');
    });
    test('inactive by default, provisioning requires a name, role and unique provider link', async () => {
      const { accounts, players, identities } = await fixture();
      const player = await players.findById(PLAYER_1);
      expect(await accounts.find(PLAYER_1)).toMatchObject({
        isActive: false,
        authUserId: null,
        role: null,
        displayName: null,
      });
      const input = {
        playerId: PLAYER_1,
        authUserId: PLAYER_2,
        role: 'teacher' as const,
        displayName: 'Teacher',
        addressForm: null,
        isActive: true,
      };
      for (const invalid of [
        { role: null },
        { authUserId: null },
        { displayName: null },
        { displayName: '  ' },
      ])
        await expect(accounts.save({ ...input, ...invalid })).rejects.toThrow();
      const saved = await accounts.save(input);
      expect(await accounts.find(PLAYER_1)).toEqual(saved);
      await expect(accounts.save({ ...input, playerId: PLAYER_2 })).rejects.toThrow();
      const identity = {
        playerId: PLAYER_1,
        identifierDigest: 'ab'.repeat(32),
        authAlias: 'demo@example.invalid',
        keyVersion: 1,
      };
      await expect(identities.create({ ...identity, identifierDigest: 'ab' })).rejects.toThrow();
      const created = await identities.create(identity);
      expect(await identities.findByDigest(identity.identifierDigest)).toEqual(created);
      expect(await players.findById(PLAYER_1)).toEqual(player);
    });
    test('classes are listed by their owner, archived ones too', async () => {
      const { classes, a, b, make, teacher } = await fixture();
      await teacher(PLAYER_1);
      const mine = await make('Mine', PLAYER_1);
      await classes.archive(b.id);
      expect(mine.ownerId).toBe(PLAYER_1);
      expect((await classes.find(a.id))?.ownerId).toBe(OWNER);
      expect((await classes.listByOwner(OWNER)).map(({ name }) => name).sort()).toEqual(['A', 'B']);
      expect(await classes.listByOwner(PLAYER_1)).toEqual([mine]);
      expect(await classes.listByOwner(PLAYER_2)).toEqual([]);
      expect(await classes.listByOwner('abc')).toEqual([]);
    });
    test('only a teacher can own a class', async () => {
      const { accounts, classes, make } = await fixture();
      /* A player without a role, then a student, then nobody */
      await expect(make('No role', PLAYER_1)).rejects.toThrow();
      await accounts.save({
        playerId: PLAYER_1,
        authUserId: PLAYER_1,
        displayName: 'Student',
        role: 'student',
        isActive: true,
        addressForm: null,
      });
      await expect(make('Student', PLAYER_1)).rejects.toThrow();
      await expect(make('Nobody', 'a02da1ba-09fd-4da3-99e1-f84cd2de0008')).rejects.toThrow();
      expect(await classes.listByOwner(PLAYER_1)).toEqual([]);
    });
    test('an owner stays a teacher while she owns a class, and can still be disabled', async () => {
      const { accounts, teacher } = await fixture();
      const owner = await teacher(OWNER);
      await expect(accounts.save({ ...owner, role: 'student' })).rejects.toThrow();
      await expect(accounts.save({ ...owner, role: null, isActive: false })).rejects.toThrow();
      expect((await accounts.find(OWNER))?.role).toBe('teacher');
      expect((await accounts.save({ ...owner, isActive: false })).isActive).toBe(false);
      /* A teacher who owns none can change role */
      const other = await teacher(PLAYER_2);
      expect((await accounts.save({ ...other, role: 'student' })).role).toBe('student');
    });
    test('active memberships are unique and can be ended and renewed', async () => {
      const { organizations, org, classes, memberships, a, b } = await fixture();
      await expect(organizations.create({ name: '  ', type: 'program' })).rejects.toThrow();
      await expect(
        classes.create({ organizationId: org.id, name: '\t', academicYear: null, ownerId: OWNER }),
      ).rejects.toThrow();
      expect(await organizations.find(org.id)).toEqual(org);
      expect(await classes.find(a.id)).toEqual(a);
      const first = await memberships.join(a.id, PLAYER_1);
      await expect(memberships.join(a.id, PLAYER_1)).rejects.toThrow(DuplicateMembershipError);
      await memberships.join(b.id, PLAYER_1);
      await memberships.join(a.id, PLAYER_2);
      expect(await memberships.listByPlayer(PLAYER_1)).toHaveLength(2);
      expect(await memberships.listByClass(a.id)).toHaveLength(2);
      expect((await memberships.leave(a.id, PLAYER_1))?.leftAt).toBeTruthy();
      expect(await memberships.listByPlayer(PLAYER_1)).toHaveLength(1);
      expect((await memberships.join(a.id, PLAYER_1)).id).not.toBe(first.id);
      expect((await classes.archive(a.id))?.archivedAt).toBeTruthy();
      expect((await organizations.deactivate(org.id))?.isActive).toBe(false);
    });
    test('a duplicate anywhere in a batch rejects every assignment', async () => {
      const { assignments, a, b, batch } = await fixture();
      const create = (...classIds: string[]) => assignments.createMany({ ...batch, classIds });
      await expect(create()).rejects.toThrow();
      await expect(create(a.id, a.id)).rejects.toThrow(DuplicateAssignmentError);
      const [first] = await create(a.id);
      await expect(create(b.id, a.id)).rejects.toThrow(DuplicateAssignmentError);
      expect(await assignments.listByClass(b.id)).toEqual([]);
      expect(await assignments.listByClass(a.id)).toEqual([first]);
      if (!first) throw new Error('Expected assignment');
      expect((await assignments.archive(first.id))?.archivedAt).toBeTruthy();
      expect(await assignments.listByClass(a.id)).toEqual([]);
      const dueAt = '2026-12-24T21:59:59.000Z';
      const rows = await assignments.createMany({ ...batch, dueAt, classIds: [a.id, b.id] });
      expect(rows.map((r) => r.classId).sort()).toEqual([a.id, b.id].sort());
      for (const row of rows) expect(row.dueAt).toBe(dueAt);
    });
    test('two concurrent assignments of the same unit produce one winner', async () => {
      const { assignments, a, batch } = await fixture();
      const assign = () => assignments.createMany({ ...batch, classIds: [a.id] });
      const results = await Promise.allSettled([assign(), assign()]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(results.find((r) => r.status === 'rejected')?.reason).toBeInstanceOf(DuplicateAssignmentError);
      expect(await assignments.listByClass(a.id)).toHaveLength(1);
    });
    test('students see only assignments through current memberships in active classes and organizations', async () => {
      const { assignments, classes, memberships, organizations, org, a, b, batch } = await fixture();
      await memberships.join(a.id, PLAYER_1);
      await memberships.join(b.id, PLAYER_2);
      const dueAt = '2026-12-24T21:59:59.000Z';
      const [first] = await assignments.createMany({ ...batch, classIds: [a.id], dueAt });
      await assignments.createMany({ ...batch, classIds: [b.id], unitId: 'bully' });
      expect(await assignments.listActiveByStudent(PLAYER_1)).toEqual([
        { unitId: 'stranger', className: a.name, dueAt },
      ]);
      expect(await assignments.listActiveByStudent(PLAYER_2)).toEqual([
        { unitId: 'bully', className: b.name, dueAt: null },
      ]);
      if (!first) throw new Error('Expected assignment');

      await assignments.archive(first.id);
      expect(await assignments.listActiveByStudent(PLAYER_1)).toEqual([]);
      const [renewed] = await assignments.createMany({ ...batch, classIds: [a.id] });
      if (!renewed) throw new Error('Expected renewed assignment');
      await memberships.leave(a.id, PLAYER_1);
      expect(await assignments.listActiveByStudent(PLAYER_1)).toEqual([]);
      await memberships.join(a.id, PLAYER_1);
      expect(await assignments.listActiveByStudent(PLAYER_1)).toHaveLength(1);
      await classes.archive(a.id);
      expect(await assignments.listActiveByStudent(PLAYER_1)).toEqual([]);

      const activeOrganization = await organizations.create({ name: 'Active', type: 'school' });
      const activeClass = await classes.create({
        organizationId: activeOrganization.id,
        name: 'C',
        academicYear: null,
        ownerId: OWNER,
      });
      await memberships.join(activeClass.id, PLAYER_1);
      await assignments.createMany({ ...batch, classIds: [activeClass.id] });
      expect(await assignments.listActiveByStudent(PLAYER_1)).toHaveLength(1);
      await organizations.deactivate(activeOrganization.id);
      expect(await assignments.listActiveByStudent(PLAYER_1)).toEqual([]);
      expect((await organizations.find(org.id))?.isActive).toBe(true);
    });
    test('missing references cannot leave partial writes', async () => {
      const { assignments, a, batch } = await fixture();
      await expect(assignments.createMany({ ...batch, classIds: [a.id, PLAYER_2] })).rejects.toThrow();
      await expect(
        assignments.createMany({ ...batch, unitId: 'missing', classIds: [a.id] }),
      ).rejects.toThrow();
      expect(await assignments.listByClass(a.id)).toEqual([]);
    });
  });
}
