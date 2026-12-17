import { checkBatch, DuplicateAssignmentError, type EducationRepositories } from '../education.ts';
import { timestamp, type LocalOptions } from './options.ts';
import type { Store } from './store.ts';
import type { LocalData } from './local-data.ts';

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
      save: (input) =>
        write((data) => {
          const saved = data.accounts.find((a) => a.playerId === input.playerId);
          if (!saved) throw new Error('Unknown player');
          Object.assign(saved, input, { updatedAt: now() });
          return saved;
        }),
    },
    identities: {
      create: (input) =>
        write((data) => {
          const row = { ...input, createdAt: now() };
          data.identities.push(row);
          return row;
        }),
      findByDigest: (digest) =>
        read((data) => data.identities.find((i) => i.identifierDigest === digest) ?? null),
    },
    organizations: {
      create: (input) =>
        write((data) => {
          const at = now();
          const row = { ...input, id: newId(), isActive: true, createdAt: at, updatedAt: at };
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
      create: (input) =>
        write((data) => {
          const row = { ...input, id: newId(), createdAt: now(), archivedAt: null };
          data.classes.push(row);
          return row;
        }),
      find: (id) => read((data) => data.classes.find((c) => c.id === id) ?? null),
      archive: (id) => write((data) => archive(data.classes, id, now())),
    },
    memberships: {
      join: (classId, playerId) =>
        write((data) => {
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
    },
    assignments: {
      createMany: (input) =>
        write((data) => {
          checkBatch(input);
          const { unitId, assignedBy, dueAt, classIds } = input;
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
            dueAt: dueAt === null ? null : new Date(dueAt).toISOString(),
            archivedAt: null,
          }));
          data.assignments.push(...rows);
          return rows;
        }),
      listByClass: (id) => read((data) => data.assignments.filter((a) => a.classId === id && !a.archivedAt)),
      archive: (id) => write((data) => archive(data.assignments, id, now())),
    },
  };
}
