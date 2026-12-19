import {
  STAGE_COUNT,
  STAGES,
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
    'organizations' | 'classes' | 'memberships' | 'assignments' | 'units' | 'scores'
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
          assignments.map(async ({ id, unitId, assignedAt, dueAt }) => {
            const record = await this.#repos.units.findById(unitId, lang);
            return record ? { id, unit: { id: unitId, title: record.unit.title }, assignedAt, dueAt } : null;
          }),
        );
        const assigned = summaries.filter((item) => item !== null);
        return { id: classId, name, academicYear, assignments: assigned };
      }),
    );
    return { classes, readyUnits };
  }

  /** Report saved stages and last visits for the active students and units in a teacher's own class. */
  async progress(teacherId: string, classId: string): Promise<ClassProgressResponse> {
    await requireOwnedClass(this.#repos, teacherId, classId);
    const assignments = await this.#repos.assignments.listByClass(classId);
    if (assignments.length === 0) return { units: [] };
    /* The roster and the scores are one read each, so a big class costs no more queries than a small one */
    const roster = await this.#repos.memberships.listRoster(classId);
    const students = roster.flatMap(({ playerId, displayName, role, isActive, lastVisit }) =>
      isActive && role === 'student' && displayName ? [{ playerId, name: displayName, lastVisit }] : [],
    );
    const scores = await this.#repos.scores.listByPlayers(students.map(({ playerId }) => playerId));
    const saved = new Map<string, Set<StageNumber>>();
    for (const { playerId, unitId, stage } of scores) {
      const key = JSON.stringify([playerId, unitId]);
      saved.set(key, (saved.get(key) ?? new Set<StageNumber>()).add(stage));
    }
    return {
      units: assignments.map(({ unitId }) => ({
        unitId,
        students: students.map(({ playerId, name, lastVisit }) => {
          const done = saved.get(JSON.stringify([playerId, unitId]));
          const stages = STAGES.map(({ n }) => n).filter((n) => done?.has(n));
          return {
            name,
            stagesCompleted: stages.length,
            stages,
            done: stages.length === STAGE_COUNT,
            lastVisit,
          };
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
