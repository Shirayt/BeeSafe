import {
  prepareBatch,
  DuplicateAssignmentError,
  DuplicateMembershipError,
  type EducationRepositories,
} from '../education.ts';
import type { LocalData } from './local-data.ts';
import { timestamp, type LocalOptions } from './options.ts';
import type { Store } from './store.ts';

function archive<T extends { id: string; archivedAt: string | null }>(
  rows: T[],
  id: string,
  at: string,
): T | null {
  const row = rows.find((item) => item.id === id && item.archivedAt === null);
  if (!row) return null;
  row.archivedAt = at;
  return row;
}

export function localEducation(
  store: Store,
  readyIds: ReadonlySet<string>,
  options: LocalOptions,
): EducationRepositories {
  const now = () => timestamp(options);
  const { newId } = options;
  const read = <T>(get: (data: Readonly<LocalData>) => T) => store.read((data) => structuredClone(get(data)));
  const write = <T>(change: (data: LocalData) => T) => store.write((data) => structuredClone(change(data)));
  return {
    accounts: {
      find: (playerId) => read((data) => data.accounts.find((a) => a.playerId === playerId) ?? null),
      setAddressForm: (playerId, addressForm) =>
        write((data) => {
          const account = data.accounts.find((row) => row.playerId === playerId);
          if (!account) return null;
          account.addressForm = addressForm;
          account.updatedAt = now();
          return account;
        }),
      save: ({ playerId, authUserId, displayName, role, addressForm, isActive }) =>
        write((data) => {
          const saved = data.accounts.find((account) => account.playerId === playerId);
          if (!saved) throw new Error('Unknown player');
          Object.assign(saved, { authUserId, displayName, role, addressForm, isActive, updatedAt: now() });
          return saved;
        }),
    },
    identities: {
      create: ({ playerId, identifierDigest, authAlias, keyVersion }) =>
        write((data) => {
          const row = { playerId, identifierDigest, authAlias, keyVersion, createdAt: now() };
          data.identities.push(row);
          return row;
        }),
      findByDigest: (digest) =>
        read((data) => data.identities.find((i) => i.identifierDigest === digest) ?? null),
    },
    organizations: {
      create: ({ name, type }) =>
        write((data) => {
          const at = now();
          const row = { name, type, id: newId(), isActive: true, createdAt: at, updatedAt: at };
          data.organizations.push(row);
          return row;
        }),
      find: (id) => read((data) => data.organizations.find((o) => o.id === id) ?? null),
      deactivate: (id) =>
        write((data) => {
          const row = data.organizations.find((o) => o.id === id && o.isActive);
          if (!row) return null;
          row.isActive = false;
          row.updatedAt = now();
          return row;
        }),
    },
    classes: {
      create: ({ organizationId, name, academicYear, ownerId }) =>
        write((data) => {
          const row = {
            organizationId,
            name,
            academicYear,
            ownerId,
            id: newId(),
            createdAt: now(),
            archivedAt: null,
          };
          data.classes.push(row);
          return row;
        }),
      find: (id) => read((data) => data.classes.find((c) => c.id === id) ?? null),
      listByOwner: (ownerId) => read((data) => data.classes.filter((c) => c.ownerId === ownerId)),
      archive: (id) => write((data) => archive(data.classes, id, now())),
    },
    memberships: {
      join: (classId, playerId) =>
        write((data) => {
          if (data.memberships.some((m) => m.classId === classId && m.playerId === playerId && !m.leftAt))
            throw new DuplicateMembershipError();
          const row = { id: newId(), classId, playerId, joinedAt: now(), leftAt: null };
          data.memberships.push(row);
          return row;
        }),
      leave: (classId, playerId) =>
        write((data) => {
          const row = data.memberships.find(
            (m) => m.classId === classId && m.playerId === playerId && !m.leftAt,
          );
          if (!row) return null;
          row.leftAt = now();
          return row;
        }),
      listByPlayer: (id) => read((data) => data.memberships.filter((m) => m.playerId === id && !m.leftAt)),
      listByClass: (id) => read((data) => data.memberships.filter((m) => m.classId === id && !m.leftAt)),
      listRoster: (id) =>
        read((data) => {
          const accounts = new Map(data.accounts.map((account) => [account.playerId, account]));
          const visits = new Map(data.players.map((player) => [player.id, player.lastVisit]));
          return data.memberships.flatMap(({ classId, playerId, leftAt }) => {
            const account = classId === id && !leftAt ? accounts.get(playerId) : undefined;
            if (!account) return [];
            const { displayName, role, isActive } = account;
            return [{ playerId, displayName, role, isActive, lastVisit: visits.get(playerId) ?? null }];
          });
        }),
    },
    assignments: {
      async createMany(input) {
        const { unitId, assignedBy, dueAt, classIds } = prepareBatch(input);
        return write((data) => {
          if (!readyIds.has(unitId) && !data.units.some((unit) => unit.id === unitId))
            throw new Error('Unknown assignment unit');
          const ids = new Set(classIds);
          if (data.assignments.some((a) => !a.archivedAt && a.unitId === unitId && ids.has(a.classId)))
            throw new DuplicateAssignmentError();
          const assignedAt = now();
          const rows = classIds.map((classId) => ({
            id: newId(),
            unitId,
            classId,
            assignedBy,
            assignedAt,
            dueAt,
            archivedAt: null,
          }));
          data.assignments.push(...rows);
          return rows;
        });
      },
      listByClass: (id) => read((data) => data.assignments.filter((a) => a.classId === id && !a.archivedAt)),
      listActiveByStudent: (id) =>
        read((data) => {
          const current = new Set(
            data.memberships
              .filter((membership) => membership.playerId === id && membership.leftAt === null)
              .map((membership) => membership.classId),
          );
          const activeOrganizations = new Set(
            data.organizations.filter((organization) => organization.isActive).map(({ id }) => id),
          );
          const classes = new Map(
            data.classes
              .filter(
                (classroom) =>
                  current.has(classroom.id) &&
                  classroom.archivedAt === null &&
                  activeOrganizations.has(classroom.organizationId),
              )
              .map((classroom) => [classroom.id, classroom.name]),
          );
          return data.assignments.flatMap((assignment) => {
            const className = classes.get(assignment.classId);
            return assignment.archivedAt === null && className !== undefined
              ? [{ unitId: assignment.unitId, dueAt: assignment.dueAt, className }]
              : [];
          });
        }),
      archive: (id) => write((data) => archive(data.assignments, id, now())),
    },
  };
}
