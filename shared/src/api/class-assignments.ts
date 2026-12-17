export interface ClassUnit {
  id: string;
  title: string;
}

export interface ClassAssignmentView {
  id: string;
  unit: ClassUnit;
}

export interface TeacherClassView {
  id: string;
  name: string;
  assignments: ClassAssignmentView[];
}

export interface TeacherClassesResponse {
  classes: TeacherClassView[];
  readyUnits: ClassUnit[];
}

export interface AssignClassUnitRequest {
  unitId: string;
}

export interface AssignClassUnitResponse {
  outcome: 'assigned' | 'already_assigned';
}
