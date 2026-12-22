/**
 * Which classes a teacher may see and act on. This is the only place that decides it, and every endpoint about a
 * teacher's class goes through it. A class is open to her when she owns it, it is not archived and its
 * organization is active. Membership of the class gives a teacher nothing. A class that is not open to her is
 * answered as one that does not exist (404), so the answer does not tell that it is there
 */
import type { Classroom } from '@beesafe/shared';
import { NotFoundError } from '../errors/app-error.ts';
import type { SharedRepositories } from '../repositories/repositories.ts';

type ClassRepositories = Pick<SharedRepositories, 'classes' | 'organizations'>;

/** The class, when it is the teacher's to act on, and otherwise NotFoundError */
export async function requireOwnedClass(
  repos: ClassRepositories,
  teacherId: string,
  classId: string,
): Promise<Classroom> {
  const classroom = await repos.classes.find(classId);
  if (classroom?.ownerId !== teacherId || !(await isInUse(repos, classroom)))
    throw new NotFoundError('class_not_found', 'Class not found');
  return classroom;
}

/** The teacher's classes: the newest academic year first (none last), then by name, then by ID */
export async function listOwnedClasses(repos: ClassRepositories, teacherId: string): Promise<Classroom[]> {
  const owned = await repos.classes.listByOwner(teacherId);
  const inUse = await Promise.all(owned.map((classroom) => isInUse(repos, classroom)));
  return owned.filter((_, index) => inUse[index]).sort(byYearThenName);
}

async function isInUse(repos: ClassRepositories, classroom: Classroom): Promise<boolean> {
  if (classroom.archivedAt) return false;
  const organization = await repos.organizations.find(classroom.organizationId);
  return organization?.isActive === true;
}

/* Sorted here and not in the repositories, so every store gives the same order */
const compare = new Intl.Collator('he', { numeric: true }).compare;
const byYearThenName = (a: Classroom, b: Classroom): number =>
  compare(b.academicYear ?? '', a.academicYear ?? '') || compare(a.name, b.name) || compare(a.id, b.id);
