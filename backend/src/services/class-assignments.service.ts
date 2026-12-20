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
import type { UnitsRepository } from '../repositories/units.repository.ts';
import type { AssignableUnits } from './unit-access.ts';

type ClassRepositories = Pick<
  Repositories,
  'organizations' | 'classes' | 'memberships' | 'assignments' | 'scores'
>;

/** The units of the live app, from its units repository */
export const assignableFromRepository = (units: UnitsRepository): AssignableUnits => ({
  readyUnits: async (teacherId, lang) =>
    (await units.listForPlayer(teacherId, lang))
      .filter(({ createdBy }) => createdBy === null)
      .map(({ unit }) => ({ id: unit.id, title: unit.title })),
  titleOf: async (unitId, lang) => (await units.findById(unitId, lang))?.unit.title ?? null,
  /* The live app assigns ready-made units only */
  isAssignable: async (_teacherId, unitId) => (await units.findById(unitId))?.createdBy === null,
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

  /** The classes and ready-made units available to the signed-in teacher, their titles in `lang` when they have it */
  async list(teacherId: string, lang?: string): Promise<TeacherClassesResponse> {
    const [owned, readyUnits] = await Promise.all([
      listOwnedClasses(this.#repos, teacherId),
      this.#units.readyUnits(teacherId, lang),
    ]);
    const classes = await Promise.all(
      owned.map(async ({ id: classId, name, academicYear }) => {
        const assignments = await this.#repos.assignments.listByClass(classId);
        const summaries = await Promise.all(
          assignments.map(async ({ id, unitId, assignedAt, dueAt }) => {
            const title = await this.#units.titleOf(unitId, lang);
            return title === null ? null : { id, unit: { id: unitId, title }, assignedAt, dueAt };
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

  /** Assign a unit the teacher may assign (ready-made, or on version 5 their own published one) once, to a class they own. */
  async assign(teacherId: string, classId: string, unitId: string): Promise<AssignClassUnitResponse> {
    await requireOwnedClass(this.#repos, teacherId, classId);
    if (!(await this.#units.isAssignable(teacherId, unitId)))
      throw new NotFoundError('unit_not_found', 'Unit not found');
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
