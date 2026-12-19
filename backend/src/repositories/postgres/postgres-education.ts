import {
  isRecord,
  type Assignment,
  type Classroom,
  type ClassMembership,
  type Organization,
} from '@beesafe/shared';
import { digestSchema } from '../../schemas/education.ts';
import {
  prepareBatch,
  DuplicateAssignmentError,
  DuplicateMembershipError,
  type ActiveStudentAssignment,
  type EducationRepositories,
  type RosterEntry,
  type Account,
  type LoginIdentity,
} from '../education.ts';
import { iso, isUuid, json, type Db } from './db.ts';

const ACCOUNT = `id as "playerId", auth_user_id as "authUserId", display_name as "displayName", role,
 address_form as "addressForm", is_active as "isActive", ${iso('updated_at')} as "updatedAt"`;
const IDENTITY = `player_id as "playerId", encode(identifier_digest, 'hex') as "identifierDigest",
 auth_alias as "authAlias", key_version as "keyVersion", ${iso('created_at')} as "createdAt"`;
const ORGANIZATION = `id, name, type, is_active as "isActive", ${iso('created_at')} as "createdAt", ${iso('updated_at')} as "updatedAt"`;
const CLASSROOM = `id, name, organization_id as "organizationId", academic_year as "academicYear",
 owner_id as "ownerId", ${iso('created_at')} as "createdAt", ${iso('archived_at')} as "archivedAt"`;
const MEMBERSHIP = `id, class_id as "classId", player_id as "playerId", ${iso('joined_at')} as "joinedAt", ${iso('left_at')} as "leftAt"`;
const ASSIGNMENT = `id, class_id as "classId", unit_id as "unitId", assigned_by as "assignedBy",
 ${iso('assigned_at')} as "assignedAt", ${iso('due_at')} as "dueAt", ${iso('archived_at')} as "archivedAt"`;

export function postgresEducation(db: Db): EducationRepositories {
  /** Only for statements whose parameters are all UUIDs. Invalid IDs cannot match a row. */
  async function listByIds<T extends object>(sql: string, ids: string[]): Promise<T[]> {
    return ids.every(isUuid) ? db.query<T>(sql, ids) : [];
  }
  async function oneByIds<T extends object>(sql: string, ids: string[]): Promise<T | null> {
    return (await listByIds<T>(sql, ids))[0] ?? null;
  }
  async function first<T extends object>(sql: string, params: unknown[]): Promise<T | null> {
    return (await db.query<T>(sql, params))[0] ?? null;
  }
  async function required<T extends object>(sql: string, params: unknown[]): Promise<T> {
    const row = await first<T>(sql, params);
    if (!row) throw new Error('Expected a saved record');
    return row;
  }
  return {
    accounts: {
      find: (id) => oneByIds<Account>(`select ${ACCOUNT} from players where id = $1`, [id]),
      async setAddressForm(playerId, addressForm) {
        if (!isUuid(playerId)) return null;
        return first<Account>(
          `update players set address_form = $2, updated_at = now() where id = $1 returning ${ACCOUNT}`,
          [playerId, addressForm],
        );
      },
      save: (account) =>
        required<Account>(
          `update players set auth_user_id = $2, display_name = $3, role = $4,
             address_form = $5, is_active = $6, updated_at = now() where id = $1 returning ${ACCOUNT}`,
          [
            account.playerId,
            account.authUserId,
            account.displayName,
            account.role,
            account.addressForm,
            account.isActive,
          ],
        ),
    },
    identities: {
      create: async (identity) =>
        required<LoginIdentity>(
          `insert into private.login_identities(player_id, identifier_digest, auth_alias, key_version)
             values($1, decode($2, 'hex'), $3, $4) returning ${IDENTITY}`,
          [
            identity.playerId,
            digestSchema.parse(identity.identifierDigest),
            identity.authAlias,
            identity.keyVersion,
          ],
        ),
      async findByDigest(digest) {
        if (!digestSchema.safeParse(digest).success) return null;
        return first<LoginIdentity>(
          `select ${IDENTITY} from private.login_identities where identifier_digest = decode($1, 'hex')`,
          [digest],
        );
      },
    },
    organizations: {
      create: (organization) =>
        required<Organization>(
          `insert into organizations(name, type) values($1, $2) returning ${ORGANIZATION}`,
          [organization.name, organization.type],
        ),
      find: (id) => oneByIds<Organization>(`select ${ORGANIZATION} from organizations where id = $1`, [id]),
      deactivate: (id) =>
        oneByIds<Organization>(
          `update organizations set is_active = false, updated_at = now() where id = $1 and is_active returning ${ORGANIZATION}`,
          [id],
        ),
    },
    classes: {
      create: (classroom) =>
        required<Classroom>(
          `insert into classes(organization_id, name, academic_year, owner_id) values($1, $2, $3, $4)
           returning ${CLASSROOM}`,
          [classroom.organizationId, classroom.name, classroom.academicYear, classroom.ownerId],
        ),
      find: (id) => oneByIds<Classroom>(`select ${CLASSROOM} from classes where id = $1`, [id]),
      listByOwner: (ownerId) =>
        listByIds<Classroom>(`select ${CLASSROOM} from classes where owner_id = $1 order by created_at, id`, [
          ownerId,
        ]),
      archive: (id) =>
        oneByIds<Classroom>(
          `update classes set archived_at = now() where id = $1 and archived_at is null returning ${CLASSROOM}`,
          [id],
        ),
    },
    memberships: {
      async join(classId, playerId) {
        const membership = await first<ClassMembership>(
          `insert into class_members(class_id, player_id) values($1, $2)
           on conflict (class_id, player_id) where left_at is null do nothing
           returning ${MEMBERSHIP}`,
          [classId, playerId],
        );
        if (!membership) throw new DuplicateMembershipError();
        return membership;
      },
      leave: (classId, playerId) =>
        oneByIds<ClassMembership>(
          `update class_members set left_at = now() where class_id = $1 and player_id = $2 and left_at is null returning ${MEMBERSHIP}`,
          [classId, playerId],
        ),
      listByClass: (id) =>
        listByIds<ClassMembership>(
          `select ${MEMBERSHIP} from class_members where class_id = $1 and left_at is null order by joined_at, id`,
          [id],
        ),
      listRoster: (id) =>
        listByIds<RosterEntry>(
          `select p.id as "playerId", p.display_name as "displayName", p.role, p.is_active as "isActive",
             p.last_visit::text as "lastVisit"
           from class_members m
           join players p on p.id = m.player_id
           where m.class_id = $1 and m.left_at is null
           order by m.joined_at, m.id`,
          [id],
        ),
      listByPlayer: (id) =>
        listByIds<ClassMembership>(
          `select ${MEMBERSHIP} from class_members where player_id = $1 and left_at is null order by joined_at, id`,
          [id],
        ),
    },
    assignments: {
      async createMany(input) {
        const { classIds, unitId, assignedBy, dueAt } = prepareBatch(input);
        try {
          // One statement even through a transaction pooler. Let the partial unique index arbitrate concurrent inserts.
          return await db.query<Assignment>(
            `insert into assignments(class_id, unit_id, assigned_by, due_at)
             select value::uuid, $2, $3, $4 from jsonb_array_elements_text($1::text::jsonb)
             returning ${ASSIGNMENT}`,
            [json(classIds), unitId, assignedBy, dueAt],
          );
        } catch (error) {
          // postgres.js and PGlite use different names for the constraint field.
          if (
            isRecord(error) &&
            error.code === '23505' &&
            (error.constraint_name ?? error.constraint) === 'assignments_one_active'
          )
            throw new DuplicateAssignmentError();
          throw error;
        }
      },
      listByClass: (id) =>
        listByIds<Assignment>(
          `select ${ASSIGNMENT} from assignments where class_id = $1 and archived_at is null order by assigned_at, id`,
          [id],
        ),
      listActiveByStudent: (id) =>
        listByIds<ActiveStudentAssignment>(
          `select a.unit_id as "unitId", c.name as "className", ${iso('a.due_at')} as "dueAt"
           from class_members m
           join classes c on c.id=m.class_id and c.archived_at is null
           join organizations o on o.id=c.organization_id and o.is_active
           join assignments a on a.class_id=c.id and a.archived_at is null
           where m.player_id=$1 and m.left_at is null
           order by a.assigned_at, a.id`,
          [id],
        ),
      archive: (id) =>
        oneByIds<Assignment>(
          `update assignments set archived_at = now() where id = $1 and archived_at is null returning ${ASSIGNMENT}`,
          [id],
        ),
    },
  };
}
