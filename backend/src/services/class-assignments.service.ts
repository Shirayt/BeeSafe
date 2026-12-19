import {
  completedStageCount,
  STAGE_COUNT,
  type AssignClassUnitResponse,
  type ClassProgressResponse,
  type StageNumber,
  type TeacherClassesResponse,
} from '@beesafe/shared';
import { NotFoundError } from '../errors/app-error.ts';
import { DuplicateAssignmentError } from '../repositories/education.ts';
import type { Repositories } from '../repositories/repositories.ts';
import type { UnitsRepository } from '../repositories/units.repository.ts';
import type { AssignableUnits } from './unit-access.ts';

type ClassRepositories = Pick<
  Repositories,
  'organizations' | 'classes' | 'memberships' | 'assignments' | 'accounts' | 'scores'
>;

/** The units of the live app, from its units repository */
export const assignableFromRepository = (units: UnitsRepository): AssignableUnits => ({
  readyUnits: async (teacherId, lang) =>
    (await units.listForPlayer(teacherId, lang))
      .filter(({ createdBy }) => createdBy === null)
      .map(({ unit }) => ({ id: unit.id, title: unit.title })),
  titleOf: async (unitId, lang) => (await units.findById(unitId, lang))?.unit.title ?? null,
  isReady: async (unitId) => (await units.findById(unitId))?.createdBy === null,
});

/** Lists a teacher's assignable classes and assigns one ready-made unit to a class. */
export class ClassAssignmentsService {
  readonly #repos: ClassRepositories;
  readonly #units: AssignableUnits;

  /** `units` are the repositories' own unless the app gives its own (the version 5 demo) */
  constructor(repos: ClassRepositories & { units?: UnitsRepository }, units?: AssignableUnits) {
    this.#repos = repos;
    const own = units ?? (repos.units ? assignableFromRepository(repos.units) : undefined);
    if (!own) throw new Error('ClassAssignmentsService needs the units, or a units repository');
    this.#units = own;
  }

  /** A teacher's active memberships define the classes visible to the dashboard. */
  async #activeClass(classId: string) {
    const classroom = await this.#repos.classes.find(classId);
    if (!classroom || classroom.archivedAt) return null;
    const organization = await this.#repos.organizations.find(classroom.organizationId);
    return organization?.isActive ? classroom : null;
  }

  /** The classes and ready-made units available to the signed-in teacher, their titles in `lang` when they have it */
  async list(teacherId: string, lang?: string): Promise<TeacherClassesResponse> {
    const [memberships, readyUnits] = await Promise.all([
      this.#repos.memberships.listByPlayer(teacherId),
      this.#units.readyUnits(teacherId, lang),
    ]);
    const classes = await Promise.all(
      memberships.map(async ({ classId }) => {
        const classroom = await this.#activeClass(classId);
        if (!classroom) return null;
        const assignments = await this.#repos.assignments.listByClass(classId);
        const summaries = await Promise.all(
          assignments.map(async ({ id, unitId }) => {
            const title = await this.#units.titleOf(unitId, lang);
            return title === null ? null : { id, unit: { id: unitId, title } };
          }),
        );
        return { id: classId, name: classroom.name, assignments: summaries.filter((item) => item !== null) };
      }),
    );
    return { classes: classes.filter((item) => item !== null), readyUnits };
  }

  async #requireClass(teacherId: string, classId: string): Promise<void> {
    const memberships = await this.#repos.memberships.listByPlayer(teacherId);
    if (
      !memberships.some((membership) => membership.classId === classId) ||
      !(await this.#activeClass(classId))
    )
      throw new NotFoundError('class_not_found', 'Class not found');
  }

  /** Report saved stages for the active students and units in a teacher's own class. */
  async progress(teacherId: string, classId: string): Promise<ClassProgressResponse> {
    await this.#requireClass(teacherId, classId);
    const assignments = await this.#repos.assignments.listByClass(classId);
    if (assignments.length === 0) return { units: [] };
    const assignedIds = new Set(assignments.map(({ unitId }) => unitId));
    const memberships = await this.#repos.memberships.listByClass(classId);
    const roster = await Promise.all(
      memberships.map(async ({ playerId }) => {
        const account = await this.#repos.accounts.find(playerId);
        if (!account?.isActive || account.role !== 'student' || !account.displayName) return null;
        const stagesByUnit = new Map<string, StageNumber[]>();
        for (const { unitId, stage } of await this.#repos.scores.listByPlayer(playerId)) {
          if (!assignedIds.has(unitId)) continue;
          const stages = stagesByUnit.get(unitId) ?? [];
          stages.push(stage);
          stagesByUnit.set(unitId, stages);
        }
        return { name: account.displayName, stagesByUnit };
      }),
    );
    const students = roster.filter((student) => student !== null);
    return {
      units: assignments.map(({ unitId }) => ({
        unitId,
        students: students.map(({ name, stagesByUnit }) => {
          const stagesCompleted = completedStageCount(stagesByUnit.get(unitId) ?? []);
          return { name, stagesCompleted, done: stagesCompleted === STAGE_COUNT };
        }),
      })),
    };
  }

  /** Assign a ready-made unit once, after checking the teacher's active class membership. */
  async assign(teacherId: string, classId: string, unitId: string): Promise<AssignClassUnitResponse> {
    await this.#requireClass(teacherId, classId);
    if (!(await this.#units.isReady(unitId)))
      throw new NotFoundError('unit_not_found', 'Ready-made unit not found');
    try {
      await this.#repos.assignments.createMany({
        classIds: [classId],
        unitId,
        assignedBy: teacherId,
        dueAt: null,
      });
      return { outcome: 'assigned' };
    } catch (error) {
      if (!(error instanceof DuplicateAssignmentError)) throw error;
      return { outcome: 'already_assigned' };
    }
  }
}
