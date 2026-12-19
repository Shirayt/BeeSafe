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
import { listOwnedClasses, requireOwnedClass } from './class-access.ts';

/** Lists a teacher's assignable classes and assigns one ready-made unit to a class. */
export class ClassAssignmentsService {
  readonly #repos: Pick<
    Repositories,
    'organizations' | 'classes' | 'memberships' | 'assignments' | 'units' | 'accounts' | 'scores'
  >;

  constructor(repos: Repositories) {
    this.#repos = repos;
  }

  /** The classes and ready-made units available to the signed-in teacher, their titles in `lang` when they have it */
  async list(teacherId: string, lang?: string): Promise<TeacherClassesResponse> {
    const [owned, units] = await Promise.all([
      listOwnedClasses(this.#repos, teacherId),
      this.#repos.units.listForPlayer(teacherId, lang),
    ]);
    const readyUnits = units
      .filter(({ createdBy }) => createdBy === null)
      .map(({ unit }) => ({
        id: unit.id,
        title: unit.title,
      }));
    const classes = await Promise.all(
      owned.map(async ({ id: classId, name, academicYear }) => {
        const assignments = await this.#repos.assignments.listByClass(classId);
        const summaries = await Promise.all(
          assignments.map(async ({ id, unitId }) => {
            const record = await this.#repos.units.findById(unitId, lang);
            return record ? { id, unit: { id: unitId, title: record.unit.title } } : null;
          }),
        );
        const assigned = summaries.filter((item) => item !== null);
        return { id: classId, name, academicYear, assignments: assigned };
      }),
    );
    return { classes, readyUnits };
  }

  /** Report saved stages for the active students and units in a teacher's own class. */
  async progress(teacherId: string, classId: string): Promise<ClassProgressResponse> {
    await requireOwnedClass(this.#repos, teacherId, classId);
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

  /** Assign a ready-made unit once, to a class the teacher owns. */
  async assign(teacherId: string, classId: string, unitId: string): Promise<AssignClassUnitResponse> {
    await requireOwnedClass(this.#repos, teacherId, classId);
    const unit = await this.#repos.units.findById(unitId);
    if (unit?.createdBy !== null) throw new NotFoundError('unit_not_found', 'Ready-made unit not found');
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
