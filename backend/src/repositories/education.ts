import type {
  AddressForm,
  Assignment,
  Classroom,
  ClassMembership,
  Organization,
  UserRole,
} from '@beesafe/shared';
import { assignmentBatchSchema } from '../schemas/education.ts';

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

export class DuplicateMembershipError extends Error {
  override name = 'DuplicateMembershipError';
  constructor() {
    super('The player is already an active member of this class');
  }
}

export class DuplicateAssignmentError extends Error {
  override name = 'DuplicateAssignmentError';
  constructor() {
    super('The unit is already assigned to one of these classes');
  }
}

export function prepareBatch(input: AssignmentBatch): AssignmentBatch {
  const batch = assignmentBatchSchema.parse(input);
  if (new Set(batch.classIds).size !== batch.classIds.length) throw new DuplicateAssignmentError();
  return batch;
}

/** A current member of a class, with what class progress reads of her account and her profile */
export type RosterEntry = Pick<Account, 'playerId' | 'displayName' | 'role' | 'isActive'> & {
  lastVisit: string | null;
};

/** An active assignment as shown to one of the class's students. */
export type ActiveStudentAssignment = Pick<Assignment, 'unitId' | 'dueAt'> & { className: string };

export interface EducationRepositories {
  accounts: {
    find(playerId: string): Promise<Account | null>;
    /** Full replacement for provisioning only. Profile edits must use field-specific operations. */
    save(account: Omit<Account, 'updatedAt'>): Promise<Account>;
    setAddressForm(playerId: string, addressForm: AddressForm): Promise<Account | null>;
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
    /** The owner must be a teacher: a class is never saved without one */
    create(
      input: Pick<Classroom, 'name' | 'organizationId' | 'academicYear' | 'ownerId'>,
    ): Promise<Classroom>;
    find(id: string): Promise<Classroom | null>;
    /** Every class of the owner, archived ones too, oldest first */
    listByOwner(ownerId: string): Promise<Classroom[]>;
    archive(id: string): Promise<Classroom | null>;
  };
  memberships: {
    join(classId: string, playerId: string): Promise<ClassMembership>;
    leave(classId: string, playerId: string): Promise<ClassMembership | null>;
    listByClass(classId: string): Promise<ClassMembership[]>;
    /** The current members of the class, in the order they joined, read in one go however many there are */
    listRoster(classId: string): Promise<RosterEntry[]>;
    listByPlayer(playerId: string): Promise<ClassMembership[]>;
  };
  assignments: {
    createMany(input: AssignmentBatch): Promise<Assignment[]>;
    listByClass(classId: string): Promise<Assignment[]>;
    /** Active assignments across the player's current memberships, oldest first. */
    listActiveByStudent(playerId: string): Promise<ActiveStudentAssignment[]>;
    archive(id: string): Promise<Assignment | null>;
  };
}
