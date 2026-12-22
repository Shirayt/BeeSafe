import { z } from 'zod';
import { dateTime } from './records.ts';

const name = z.string().regex(/\S/);
const id = z.uuid();
export const digestSchema = z.string().regex(/^[0-9a-f]{64}$/);

/** Validate and copy the entire batch before a write can be queued. */
export const assignmentBatchSchema = z.strictObject({
  classIds: z.array(id).min(1),
  unitId: z.string().min(1),
  assignedBy: id,
  dueAt: z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value).toISOString())
    .nullable(),
});

const account = z
  .strictObject({
    playerId: z.string(),
    authUserId: id.nullable(),
    displayName: name.nullable(),
    role: z.enum(['student', 'teacher']).nullable(),
    addressForm: z.enum(['feminine', 'masculine', 'neutral']).nullable(),
    isActive: z.boolean(),
    updatedAt: dateTime,
  })
  .refine(
    (row) => !row.isActive || (row.authUserId !== null && row.displayName !== null && row.role !== null),
    'An active account needs a provider identity, name and role',
  );

const identity = z.strictObject({
  playerId: z.string(),
  identifierDigest: digestSchema,
  authAlias: name,
  keyVersion: z.int().positive().max(32767),
  createdAt: dateTime,
});
const organization = z.strictObject({
  id,
  name,
  type: z.enum(['school', 'program', 'other']),
  isActive: z.boolean(),
  createdAt: dateTime,
  updatedAt: dateTime,
});
const classroom = z
  .strictObject({
    id,
    name,
    organizationId: id,
    academicYear: z.string().nullable(),
    ownerId: z.string(),
    createdAt: dateTime,
    archivedAt: dateTime.nullable(),
  })
  .refine((row) => !row.archivedAt || Date.parse(row.archivedAt) >= Date.parse(row.createdAt));
const membership = z
  .strictObject({ id, playerId: z.string(), classId: id, joinedAt: dateTime, leftAt: dateTime.nullable() })
  .refine((row) => !row.leftAt || Date.parse(row.leftAt) >= Date.parse(row.joinedAt));
const assignment = z
  .strictObject({
    id,
    classId: id,
    unitId: z.string(),
    assignedBy: z.string(),
    assignedAt: dateTime,
    dueAt: dateTime.nullable(),
    archivedAt: dateTime.nullable(),
  })
  .refine((row) => !row.archivedAt || Date.parse(row.archivedAt) >= Date.parse(row.assignedAt));

export const educationFields = {
  accounts: z.array(account),
  identities: z.array(identity),
  organizations: z.array(organization),
  classes: z.array(classroom),
  memberships: z.array(membership),
  assignments: z.array(assignment),
};
