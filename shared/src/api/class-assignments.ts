import type { StageNumber } from '../model/progress.ts';

/** A ready-made unit as the teacher's assignment picker names it. */
export interface ClassUnit {
  id: string;
  title: string;
}

/** One active assignment in a teacher's class. */
export interface ClassAssignmentView {
  id: string;
  unit: ClassUnit;
  /** ISO 8601 */
  assignedAt: string;
  /** ISO 8601, or null when there is no due date */
  dueAt: string | null;
}

/** A class the teacher owns, not archived, and its current ready-made assignments. */
export interface TeacherClassView {
  id: string;
  name: string;
  academicYear: string | null;
  assignments: ClassAssignmentView[];
}

/** GET /api/teacher/classes?lang=ar: the unit titles come in the interface's language when a unit has it */
export interface TeacherClassesQuery {
  lang?: string;
}

/** Data for the class-assignment section of the teacher dashboard. */
export interface TeacherClassesResponse {
  classes: TeacherClassView[];
  readyUnits: ClassUnit[];
}

/** A request to assign one ready-made unit to a class. */
export interface AssignClassUnitRequest {
  unitId: string;
}

/** Whether the class received a new assignment or already had it. */
export interface AssignClassUnitResponse {
  outcome: 'assigned' | 'already_assigned';
}

/** The only student fields the teacher gets about a class: no scores, answers or identifiers. */
export interface StudentUnitCompletion {
  name: string;
  stagesCompleted: number;
  /** The stages of the unit with a saved result, in their order */
  stages: StageNumber[];
  done: boolean;
  /** The day of the student's last visit (YYYY-MM-DD), the same in every unit; null when she never visited */
  lastVisit: string | null;
}

/** Completion for active students, grouped by the class's active assigned units. */
export interface ClassProgressResponse {
  units: { unitId: string; students: StudentUnitCompletion[] }[];
}
