/**
 * The sample class of the dashboard, with no React in it: the students (made by a seeded function, so every load
 * shows the same class), what each one's status is, and the numbers the page's cards and charts show. The same
 * numbers as the old page (legacy/js/pages/dashboard.js). Until there is login and a link between teachers and
 * students, the dashboard shows this.
 */
import { STAGE_COUNT } from '@beesafe/shared';
import type { DashboardSign } from '../../../content/types.ts';

/** The colours of the students' round marks, in turn */
const COLORS = ['#ECE6FF', '#CFF5EE', '#CFF5EE', '#FFF3C4', '#E7D6FF'] as const;
/** "Today", when the unit was assigned and when it is due: fixed, as the class is a sample (months count from 0) */
export const TODAY = new Date(2026, 11, 5);
export const ASSIGNED = new Date(2026, 10, 24);
export const DUE = new Date(2026, 11, 20);
const DAY_MS = 864e5;
/** A sign is shown with its numbers only after this many students met it, so no one can be told apart */
export const MIN_STUDENTS = 5;
/** A student who has not been in for this many days is stuck */
export const STUCK_DAYS = 5;
/** The students that stay at the very start, whatever the dice said */
const NOT_STARTED = [27, 28];
/** The XP of finishing 0 to 5 stages, before the little extra each student has */
const BASE_XP = [0, 170, 330, 480, 620, 780];
export const ACTIVITY_DAYS = 14;

export interface DemoStudent {
  id: number;
  name: string;
  /** The colour of the round mark with her initial */
  color: string;
  /** How many stages she finished */
  done: number;
  /** Whether she is in the middle of the next one */
  inProgress: boolean;
  /** How many days ago she was in; null = never */
  last: number | null;
  xp: number;
  /** When she finished each of her stages */
  dates: Date[];
}

export type Status = 'done' | 'none' | 'stuck' | 'go';

/** The class: one student for each name. The same dice on every call */
export function demoClass(names: readonly string[]): DemoStudent[] {
  let seed = 7;
  const random = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  return names.map((name, id) => {
    const r = random();
    /* The spread was written for 5 stages, so a longer path is capped */
    const done = Math.min(
      r < 0.17 ? 0 : r < 0.3 ? 1 : r < 0.48 ? 2 : r < 0.72 ? 3 : r < 0.86 ? 4 : 5,
      STAGE_COUNT,
    );
    const last =
      done === 0
        ? random() < 0.5
          ? null
          : 10 + Math.floor(random() * 5)
        : Math.floor(random() * (done < 3 && random() < 0.4 ? 9 : 4));
    const xp = done ? (BASE_XP[done] ?? 0) + Math.floor(random() * 40) : 0;
    const inProgress = done < STAGE_COUNT && last !== null && last < STUCK_DAYS;
    const dates = Array.from(
      { length: done },
      (_, k) => new Date(TODAY.getTime() - DAY_MS * ((last ?? 0) + (done - 1 - k) * 2)),
    );
    const student = {
      id,
      name,
      color: COLORS[id % COLORS.length] ?? '#ECE6FF',
      done,
      inProgress,
      last,
      xp,
      dates,
    };
    return NOT_STARTED.includes(id)
      ? { ...student, done: 0, last: null, inProgress: false, xp: 0, dates: [] }
      : student;
  });
}

export const statusOf = (student: DemoStudent): Status =>
  student.done === STAGE_COUNT
    ? 'done'
    : student.last === null
      ? 'none'
      : student.last >= STUCK_DAYS
        ? 'stuck'
        : 'go';

/** The students who need a push: stuck, or not started */
export const needPush = (students: readonly DemoStudent[]): DemoStudent[] =>
  students.filter((student) => ['stuck', 'none'].includes(statusOf(student)));

/** The average progress, in whole percent */
export const averageProgress = (students: readonly DemoStudent[]): number =>
  Math.round(
    (students.reduce((sum, student) => sum + student.done, 0) / (students.length * STAGE_COUNT)) * 100,
  );

export const finishedCount = (students: readonly DemoStudent[]): number =>
  students.filter((student) => student.done === STAGE_COUNT).length;

/** Those who were in this week */
export const activeCount = (students: readonly DemoStudent[]): number =>
  students.filter((student) => student.last !== null && student.last < 7).length;

/** The whole days from `from` to `to` */
export const daysBetween = (from: Date, to: Date): number =>
  Math.round((to.getTime() - from.getTime()) / DAY_MS);

export interface Funnel {
  /** How many students finished each stage */
  counts: number[];
  /** The stage where the most students were lost */
  weakest: number;
}

/** How many students got through each stage, and the step with the biggest drop */
export function funnel(students: readonly DemoStudent[]): Funnel {
  const counts = Array.from(
    { length: STAGE_COUNT },
    (_, stage) => students.filter((student) => student.done > stage).length,
  );
  let drop = 0;
  let weakest = 0;
  counts.forEach((count, stage) => {
    const before = stage > 0 ? (counts[stage - 1] ?? 0) : students.length;
    if (before - count > drop) {
      drop = before - count;
      weakest = stage;
    }
  });
  return { counts, weakest };
}

/** How many students were in on each of the last days, today first. Part of it is the class's real students, and
    the rest is made up, as the class is a sample */
export function activityByDay(students: readonly DemoStudent[]): number[] {
  return Array.from(
    { length: ACTIVITY_DAYS },
    (_, day) =>
      students.filter((student) => student.last === day).length +
      (day < 10 ? Math.round(4 + 6 * Math.abs(Math.sin(day * 1.7))) : 1),
  );
}

/** The signs that enough students met, the weakest first */
export const shownSigns = (signs: readonly DashboardSign[]): DashboardSign[] =>
  signs
    .filter((sign) => sign.students >= MIN_STUDENTS)
    .sort((a, b) => (a.correctPercent ?? 0) - (b.correctPercent ?? 0));

/** The signs that too few students met, which have no numbers */
export const hiddenSigns = (signs: readonly DashboardSign[]): DashboardSign[] =>
  signs.filter((sign) => sign.students < MIN_STUDENTS);

/** How well a sign is understood: under half is low, under three quarters is middling */
export const levelOf = (percent: number): 'low' | 'mid' | 'ok' =>
  percent < 50 ? 'low' : percent < 75 ? 'mid' : 'ok';
