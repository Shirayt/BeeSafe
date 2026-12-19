/** A ready-made unit as the teacher's assignment picker names it. */
export interface ClassUnit {
  id: string;
  title: string;
}

/** One active assignment in a teacher's class. */
export interface ClassAssignmentView {
  id: string;
  unit: ClassUnit;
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

/** The only student fields shown in the teacher's progress card. */
export interface StudentUnitCompletion {
  name: string;
  stagesCompleted: number;
  done: boolean;
}

/** Completion for active students, grouped by the class's active assigned units. */
export interface ClassProgressResponse {
  units: { unitId: string; students: StudentUnitCompletion[] }[];
}
