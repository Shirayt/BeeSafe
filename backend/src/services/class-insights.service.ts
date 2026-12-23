import type { ClassInsightsResponse } from '@beesafe/shared';
import { computeClassMetrics, type MetricsStudent } from '../insights/class-metrics.ts';
import { evaluateClassRules } from '../insights/class-rules.ts';
import { israelDay, weekStart } from '../insights/israel-day.ts';
import { RULES_VERSION } from '../insights/rules-config.ts';
import type { Logger } from '../logger.ts';
import type { SharedRepositories } from '../repositories/repositories.ts';
import { requireOwnedClass } from './class-access.ts';

type InsightRepositories = Pick<
  SharedRepositories,
  'organizations' | 'classes' | 'memberships' | 'assignments' | 'scores' | 'stageState' | 'classSnapshots'
>;

/** What the saved progress of a class says to its teacher. Counts only: nothing here names or identifies a student. */
export class ClassInsightsService {
  readonly #repos: InsightRepositories;
  readonly #now: () => Date;
  readonly #logger: Pick<Logger, 'warn'> | undefined;

  constructor(repos: InsightRepositories, now: () => Date = () => new Date(), logger?: Pick<Logger, 'warn'>) {
    this.#repos = repos;
    this.#now = now;
    this.#logger = logger;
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
        /* She joined or left between the two reads: she is not in this answer */
        if (joinedAt === undefined) return [];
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

    const today = israelDay(computedAt);
    const metrics = computeClassMetrics({
      today,
      students,
      units: [...assigned].map(([unitId, assignedAt]) => ({ unitId, assignedAt })),
      scores,
      states,
    });
    const { primary, secondary } = evaluateClassRules(metrics);
    const response: ClassInsightsResponse = {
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
    if (response.totals.roster > 0) await this.#saveSnapshot(classId, weekStart(today), response);
    return response;
  }

  /** Keeps the first insights of the week. The teacher gets her answer also when they cannot be saved */
  async #saveSnapshot(
    classId: string,
    week: string,
    { rulesVersion, totals, units, primary }: ClassInsightsResponse,
  ): Promise<void> {
    try {
      await this.#repos.classSnapshots.insertIfMissing({
        classId,
        weekStart: week,
        rulesVersion,
        metrics: { totals, units, primary },
      });
    } catch (error) {
      this.#logger?.warn(
        { classId, weekStart: week, err: error },
        'The weekly snapshot of the class was not saved',
      );
    }
  }
}
