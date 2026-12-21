import { STAGE_COUNT, type StageNumber } from '@beesafe/shared';

/** Where a student is in the unit: all the stages, some of them, or none */
export type Status = 'finished' | 'inProgress' | 'notStarted';

/** What the filter can be: one status, or everyone */
export type StatusChoice = Status | 'all';

export interface TableFilter {
  status: StatusChoice;
  query: string;
}

/** The part of a student the table filters and sorts by */
export interface StudentRow {
  name: string;
  stages: StageNumber[];
}

export function statusOf(stages: readonly StageNumber[]): Status {
  if (stages.length >= STAGE_COUNT) return 'finished';
  return stages.length === 0 ? 'notStarted' : 'inProgress';
}

/** The number of the day (YYYY-MM-DD) counted from 1970, by the calendar alone, so no time zone can move it */
const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);

/** Days from the last visit to `today` (both YYYY-MM-DD). null = never visited. A day after today counts as 0 */
export function daysSince(lastVisit: string | null, today: string): number | null {
  if (lastVisit === null) return null;
  return Math.max(0, dayNumber(today) - dayNumber(lastVisit));
}

/** The students that pass the filter and the search, sorted by name in the language of the page */
export function visibleRows<T extends StudentRow>(
  students: readonly T[],
  { status, query }: TableFilter,
  locale: string,
): T[] {
  const needle = query.trim().toLocaleLowerCase(locale);
  const collator = new Intl.Collator(locale);
  return students
    .filter(
      (student) =>
        (status === 'all' || statusOf(student.stages) === status) &&
        (needle === '' || student.name.toLocaleLowerCase(locale).includes(needle)),
    )
    .sort((a, b) => collator.compare(a.name, b.name));
}

export interface StatusCounts {
  all: number;
  finished: number;
  inProgress: number;
  notStarted: number;
}

export function countByStatus(students: readonly Pick<StudentRow, 'stages'>[]): StatusCounts {
  const counts: StatusCounts = { all: students.length, finished: 0, inProgress: 0, notStarted: 0 };
  for (const { stages } of students) counts[statusOf(stages)] += 1;
  return counts;
}
