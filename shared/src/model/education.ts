export type UserRole = 'student' | 'teacher';
export type AddressForm = 'feminine' | 'masculine' | 'neutral';

export interface Organization {
  id: string;
  name: string;
  type: 'school' | 'program' | 'other';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Classroom {
  id: string;
  organizationId: string;
  name: string;
  academicYear: string | null;
  /** The one teacher who owns the class. Only she can read it or act on it */
  ownerId: string;
  createdAt: string;
  archivedAt: string | null;
}

export interface ClassMembership {
  id: string;
  playerId: string;
  classId: string;
  joinedAt: string;
  leftAt: string | null;
}

export interface Assignment {
  id: string;
  classId: string;
  unitId: string;
  assignedBy: string;
  assignedAt: string;
  dueAt: string | null;
  archivedAt: string | null;
}
