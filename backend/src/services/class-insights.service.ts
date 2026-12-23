import type { ClassInsightsResponse } from '@beesafe/shared';
import { computeClassMetrics, type MetricsStudent } from '../insights/class-metrics.ts';
import { evaluateClassRules } from '../insights/class-rules.ts';
import { israelDay } from '../insights/israel-day.ts';
import { RULES_VERSION } from '../insights/rules-config.ts';
import type { SharedRepositories } from '../repositories/repositories.ts';
import { requireOwnedClass } from './class-access.ts';

type InsightRepositories = Pick<
  SharedRepositories,
  'organizations' | 'classes' | 'memberships' | 'assignments' | 'scores' | 'stageState'
>;

/** What the saved progress of a class says to its teacher. Counts only: nothing here names or identifies a student. */
export class ClassInsightsService {
  readonly #repos: InsightRepositories;
  readonly #now: () => Date;

  constructor(repos: InsightRepositories, now: () => Date = () => new Date()) {
    this.#repos = repos;
    this.#now = now;
  }

  /** The insights about a teacher's own class, from the same active students and units as the class progress. */
  async insights(teacherId: string, classId: string): Promise<ClassInsightsResponse> {
    await requireOwnedClass(this.#repos, teacherId, classId);
    const computedAt = this.#now().toISOString();
    const [roster, memberships, assignments] = await Promise.all([
      this.#repos.memberships.listRoster(classId),
      this.#repos.memberships.listByClass(classId),
      this.#repos.assignments.listByClass(classId),
    ]);

    /* Of several rows, the latest join of a player and the earliest assignment of a unit. The times are all ISO 8601 in
       UTC, so they compare as text */
    const joined = new Map<string, string>();
    for (const { playerId, joinedAt } of memberships) {
      const known = joined.get(playerId);
      if (known === undefined || joinedAt > known) joined.set(playerId, joinedAt);
    }
    const assigned = new Map<string, string>();
    for (const { unitId, assignedAt } of assignments) {
      const known = assigned.get(unitId);
      if (known === undefined || assignedAt < known) assigned.set(unitId, assignedAt);
    }

    const students = roster.flatMap(
      ({ playerId, displayName, role, isActive, lastVisit }): MetricsStudent[] => {
        if (!isActive || role !== 'student' || !displayName) return [];
        const joinedAt = joined.get(playerId);
        /* The error is logged, so it does not say which student */
        if (joinedAt === undefined) throw new Error('An active student of the class has no membership');
        return [{ playerId, lastVisit, joinedAt }];
      },
    );
    /* One read each, so a big class costs no more queries than a small one */
    const playerIds = students.map(({ playerId }) => playerId);
    const [scores, states] =
      playerIds.length === 0
        ? [[], []]
        : await Promise.all([
            this.#repos.scores.listByPlayers(playerIds),
            this.#repos.stageState.listByPlayers(playerIds),
          ]);

    const metrics = computeClassMetrics({
      today: israelDay(computedAt),
      students,
      units: [...assigned].map(([unitId, assignedAt]) => ({ unitId, assignedAt })),
      scores,
      states,
    });
    const { primary, secondary } = evaluateClassRules(metrics);
    return {
      rulesVersion: RULES_VERSION,
      computedAt,
      totals: metrics.totals,
      units: metrics.units.map(({ unitId, finished, awaitingSummary, outOfOrder, stages }) => ({
        unitId,
        finished,
        awaitingSummary,
        outOfOrder,
        stages,
      })),
      primary,
      secondary,
    };
  }
}
