import type { LocalData } from './local-data.ts';

/** Mirror references and uniqueness even when opening an edited local file. Ready unit IDs live outside the file. */
export function validEducation(data: LocalData): boolean {
  const { accounts, identities, organizations, classes, memberships, assignments } = data;
  const players = new Set(data.players.map((p) => p.id));
  const orgs = new Set(organizations.map((o) => o.id));
  const groups = new Set(classes.map((c) => c.id));
  const teachers = new Set(accounts.filter((a) => a.role === 'teacher').map((a) => a.playerId));
  const unique = (keys: string[]) => new Set(keys).size === keys.length;
  return (
    players.size === data.players.length &&
    accounts.length === players.size &&
    orgs.size === organizations.length &&
    groups.size === classes.length &&
    unique(accounts.map((a) => a.playerId)) &&
    unique(accounts.flatMap((a) => (a.authUserId ? [a.authUserId.toLowerCase()] : []))) &&
    accounts.every((a) => players.has(a.playerId)) &&
    identities.every((i) => players.has(i.playerId)) &&
    unique(identities.map((i) => i.playerId)) &&
    unique(identities.map((i) => i.authAlias)) &&
    unique(identities.map((i) => i.identifierDigest)) &&
    classes.every((c) => orgs.has(c.organizationId) && teachers.has(c.ownerId)) &&
    unique(memberships.map((m) => m.id)) &&
    memberships.every((m) => players.has(m.playerId) && groups.has(m.classId)) &&
    unique(memberships.filter((m) => !m.leftAt).map((m) => m.classId + ':' + m.playerId)) &&
    unique(assignments.map((a) => a.id)) &&
    assignments.every((a) => players.has(a.assignedBy) && groups.has(a.classId)) &&
    unique(assignments.filter((a) => !a.archivedAt).map((a) => a.classId + ':' + a.unitId))
  );
}
