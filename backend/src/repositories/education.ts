import type {
  AddressForm,
  Assignment,
  Classroom,
  ClassMembership,
  Organization,
  UserRole,
} from '@beesafe/shared';

/** Server-only provisioning records. Never merge these into a Player response. */
export interface Account {
  playerId: string;
  authUserId: string | null;
  displayName: string | null;
  role: UserRole | null;
  addressForm: AddressForm | null;
  isActive: boolean;
  updatedAt: string;
}

export interface LoginIdentity {
  playerId: string;
  /** Hex encoding of the 32-byte keyed digest. */
  identifierDigest: string;
  authAlias: string;
  keyVersion: number;
  createdAt: string;
}

export type AssignmentBatch = Pick<Assignment, 'unitId' | 'assignedBy' | 'dueAt'> & {
  classIds: readonly string[];
};

export class DuplicateAssignmentError extends Error {
  override name = 'DuplicateAssignmentError';
  constructor() {
    super('The unit is already assigned to one of these classes');
  }
}

export function checkBatch({ classIds }: AssignmentBatch): void {
  if (!classIds.length) throw new RangeError('At least one class is required');
  if (new Set(classIds).size !== classIds.length) throw new DuplicateAssignmentError();
}

export interface EducationRepositories {
  accounts: {
    find(playerId: string): Promise<Account | null>;
    save(account: Omit<Account, 'updatedAt'>): Promise<Account>;
  };
  identities: {
    create(identity: Omit<LoginIdentity, 'createdAt'>): Promise<LoginIdentity>;
    findByDigest(digest: string): Promise<LoginIdentity | null>;
  };
  organizations: {
    create(input: Pick<Organization, 'name' | 'type'>): Promise<Organization>;
    find(id: string): Promise<Organization | null>;
    deactivate(id: string): Promise<Organization | null>;
  };
  classes: {
    create(input: Pick<Classroom, 'name' | 'organizationId' | 'academicYear'>): Promise<Classroom>;
    find(id: string): Promise<Classroom | null>;
    archive(id: string): Promise<Classroom | null>;
  };
  memberships: {
    join(classId: string, playerId: string): Promise<ClassMembership>;
    leave(classId: string, playerId: string): Promise<ClassMembership | null>;
    listByClass(classId: string): Promise<ClassMembership[]>;
    listByPlayer(playerId: string): Promise<ClassMembership[]>;
  };
  assignments: {
    createMany(input: AssignmentBatch): Promise<Assignment[]>;
    listByClass(classId: string): Promise<Assignment[]>;
    archive(id: string): Promise<Assignment | null>;
  };
}
