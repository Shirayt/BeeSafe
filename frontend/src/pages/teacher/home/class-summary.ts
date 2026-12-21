import { STAGE_COUNT, STAGES, type StageNumber } from '@beesafe/shared';

/** The part of a student's progress the numbers need */
export interface Student {
  stages: StageNumber[];
  done: boolean;
  lastVisit: string | null;
}

export interface ClassSummary {
  total: number;
  /** The average share of the stages done, in percent; null when there are no students */
  average: number | null;
  /** All the stages */
  finished: number;
  /** Some of the stages, not all */
  inProgress: number;
  notStarted: number;
  /** How many students have done 0, 1, 2, 3 and 4 stages */
  distribution: [number, number, number, number, number];
  /** How many students have done each stage */
  perGame: Record<StageNumber, number>;
  visits: { today: number; lastWeek: number; awayOrNever: number };
}

/** The day `days` after `day` (YYYY-MM-DD), by the calendar alone, so the time zone cannot move it */
function addDays(day: string, days: number): string {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + days)).toISOString().slice(0, 10);
}

/** The numbers of the dashboard. `today` is the day in Asia/Jerusalem (YYYY-MM-DD); this module never reads the clock */
export function summarize(students: Student[], today: string): ClassSummary {
  const total = students.length;
  const weekStart = addDays(today, -6);
  const distribution: ClassSummary['distribution'] = [0, 0, 0, 0, 0];
  const perGame = Object.fromEntries(STAGES.map(({ n }) => [n, 0])) as Record<StageNumber, number>;
  const visits = { today: 0, lastWeek: 0, awayOrNever: 0 };
  let stagesDone = 0;

  for (const { stages, lastVisit } of students) {
    const count = Math.min(stages.length, STAGE_COUNT);
    stagesDone += count;
    distribution[count] = (distribution[count] ?? 0) + 1;
    for (const stage of new Set(stages)) perGame[stage] += 1;

    /* A day after today (a phone with the wrong date) counts as today */
    if (lastVisit !== null && lastVisit >= today) visits.today += 1;
    else if (lastVisit !== null && lastVisit >= weekStart) visits.lastWeek += 1;
    else visits.awayOrNever += 1;
  }

  const [notStarted, , , , finished] = distribution;
  return {
    total,
    average: total === 0 ? null : Math.round((stagesDone / (total * STAGE_COUNT)) * 100),
    finished,
    inProgress: total - finished - notStarted,
    notStarted,
    distribution,
    perGame,
    visits,
  };
}

/** The day of `now` in Jerusalem (YYYY-MM-DD). The page calls it once, with the time it reads */
export function todayInJerusalem(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jerusalem',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((each) => each.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}
