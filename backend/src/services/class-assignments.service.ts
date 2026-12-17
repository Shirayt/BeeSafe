import type { AssignClassUnitResponse, TeacherClassesResponse } from '@beesafe/shared';
import { NotFoundError } from '../errors/app-error.ts';
import { DuplicateAssignmentError } from '../repositories/education.ts';
import type { Repositories } from '../repositories/repositories.ts';

/** Lists a teacher's assignable classes and assigns one ready-made unit to a class. */
export class ClassAssignmentsService {
  readonly #repos: Pick<Repositories, 'organizations' | 'classes' | 'memberships' | 'assignments' | 'units'>;

  constructor(repos: Repositories) {
    this.#repos = repos;
  }

  /** A teacher's active memberships define the classes visible to the dashboard. */
  async #activeClass(classId: string) {
    const classroom = await this.#repos.classes.find(classId);
    if (!classroom || classroom.archivedAt) return null;
    const organization = await this.#repos.organizations.find(classroom.organizationId);
    return organization?.isActive ? classroom : null;
  }

  /** The classes and ready-made units available to the signed-in teacher. */
  async list(teacherId: string): Promise<TeacherClassesResponse> {
    const [memberships, units] = await Promise.all([
      this.#repos.memberships.listByPlayer(teacherId),
      this.#repos.units.listForPlayer(teacherId),
    ]);
    const readyUnits = units
      .filter(({ createdBy }) => createdBy === null)
      .map(({ unit }) => ({
        id: unit.id,
        title: unit.title,
      }));
    const classes = await Promise.all(
      memberships.map(async ({ classId }) => {
        const classroom = await this.#activeClass(classId);
        if (!classroom) return null;
        const assignments = await this.#repos.assignments.listByClass(classId);
        const summaries = await Promise.all(
          assignments.map(async ({ id, unitId }) => {
            const record = await this.#repos.units.findById(unitId);
            return record ? { id, unit: { id: unitId, title: record.unit.title } } : null;
          }),
        );
        return { id: classId, name: classroom.name, assignments: summaries.filter((item) => item !== null) };
      }),
    );
    return { classes: classes.filter((item) => item !== null), readyUnits };
  }

  /** Assign a ready-made unit once, after checking the teacher's active class membership. */
  async assign(teacherId: string, classId: string, unitId: string): Promise<AssignClassUnitResponse> {
    const memberships = await this.#repos.memberships.listByPlayer(teacherId);
    if (
      !memberships.some((membership) => membership.classId === classId) ||
      !(await this.#activeClass(classId))
    )
      throw new NotFoundError('class_not_found', 'Class not found');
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
