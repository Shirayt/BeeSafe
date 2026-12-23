/**
 * The class's topics (docs/class-topic-alerts.md). A student's device finds the topics of her message to QueenB
 * (classTopicsOf in @beesafe/shared) and sends their names only; this service keeps one mark per class, topic and
 * student, and tells the class's teacher how many students raised each topic. The rules that keep a student from
 * being pointed at are all here:
 *
 * - no text is received, so none can be kept; the student is kept as a keyed hash (HMAC-SHA256), never her ID;
 * - a topic raised by fewer than CLASS_TOPIC_RULES.minPercent of the class (minStudentsFor, at least one student) is
 *   not shown at all;
 * - counts count only the class's current students, and are rounded down to roundTo ("at least 15"), so one more
 *   student does not show; a count below roundTo shows as "at least minStudents". Only the local demo shows them
 *   exact (exactCounts);
 * - a mark is deleted retentionDays after the student's latest one on the topic;
 * - only the class's owner may ask (class-access.ts), and the answer holds no name, ID or date of anyone.
 *
 * Off (CLASS_TOPIC_ALERTS=false): a mark is dropped before anything is read, and the teacher is told it is off.
 */
import { createHmac, randomBytes } from 'node:crypto';
import {
  CLASS_TOPIC_RULES,
  CLASS_TOPICS,
  minStudentsFor,
  type ClassTopic,
  type ClassTopicView,
  type ClassTopicsResponse,
  type UserRole,
} from '@beesafe/shared';
import type { SharedRepositories } from '../repositories/repositories.ts';
import { requireOwnedClass } from './class-access.ts';

type TopicRepositories = Pick<
  SharedRepositories,
  'classes' | 'organizations' | 'memberships' | 'topicSignals'
>;

export interface ClassTopicsOptions {
  enabled: boolean;
  /** Exact counts instead of rounded-down ones: only for the local demo (CLASS_TOPIC_EXACT_COUNTS) */
  exactCounts?: boolean;
  /**
   * The secret the students' hashes are made with. Kept across restarts (LOGIN_ID_HMAC_KEY), so that a student counts
   * once; without one, a random key for this run
   */
  secret?: string;
  now?: () => Date;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const JERUSALEM = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' });
/** The day in Israel, YYYY-MM-DD, `daysBack` days before `now` */
export const dayOf = (now: Date, daysBack = 0): string =>
  JERUSALEM.format(new Date(now.getTime() - daysBack * DAY_MS));

export class ClassTopicsService {
  readonly #repos: TopicRepositories;
  readonly #enabled: boolean;
  readonly #exactCounts: boolean;
  readonly #key: Buffer;
  readonly #now: () => Date;
  #sweptOn: string | null = null;

  constructor(
    repos: TopicRepositories,
    { enabled, exactCounts = false, secret, now = () => new Date() }: ClassTopicsOptions,
  ) {
    this.#repos = repos;
    this.#enabled = enabled;
    this.#exactCounts = exactCounts;
    /* A key of its own, made from the secret, so the login key is never used for anything else as it is */
    this.#key = createHmac('sha256', secret ?? randomBytes(32))
      .update('class-topic-signals/v1')
      .digest();
    this.#now = now;
  }

  get enabled(): boolean {
    return this.#enabled;
  }

  /**
   * Keeps one mark for each topic in each class the student is in now. A teacher's message, or any while off, keeps
   * nothing. A topic the request names twice is one
   */
  async record(viewer: { playerId: string; role: UserRole }, topics: readonly ClassTopic[]): Promise<void> {
    if (!this.#enabled || viewer.role !== 'student') return;
    const unique = CLASS_TOPICS.filter((topic) => topics.includes(topic));
    if (unique.length === 0) return;
    const today = dayOf(this.#now());
    await this.#sweep(today);
    const classIds = (await this.#repos.memberships.listByPlayer(viewer.playerId))
      .filter(({ leftAt }) => leftAt === null)
      .map(({ classId }) => classId);
    for (const classId of classIds)
      for (const topic of unique)
        await this.#repos.topicSignals.note({
          classId,
          topic,
          digest: this.#digest(classId, topic, viewer.playerId),
          day: today,
        });
  }

  /** What the class's owner sees: 404 for a class that is not hers, whether the feature is on or off */
  async forClass(teacherId: string, classId: string): Promise<ClassTopicsResponse> {
    await requireOwnedClass(this.#repos, teacherId, classId);
    if (!this.#enabled) return { status: 'off' };
    const { minPercent, windowDays, alertShare, roundTo } = CLASS_TOPIC_RULES;
    const students = (await this.#repos.memberships.listRoster(classId)).filter(
      ({ isActive, role }) => isActive && role === 'student',
    );
    const classSize = students.length;
    const minStudents = minStudentsFor(classSize);
    const marks = await this.#repos.topicSignals.listSince(classId, dayOf(this.#now(), windowDays - 1));
    /* Only the class's current students: a mark of a student who has left the class, or whose account is off, is not
       counted, so a count is never more than the class */
    const topics = CLASS_TOPICS.map((topic) => {
      const current = new Set(students.map(({ playerId }) => this.#digest(classId, topic, playerId)));
      const raised = new Set(
        marks.filter((mark) => mark.topic === topic && current.has(mark.digest)).map(({ digest }) => digest),
      );
      return { topic, students: raised.size };
    })
      .filter(({ students }) => students >= minStudents)
      .sort(
        (a, b) => b.students - a.students || CLASS_TOPICS.indexOf(a.topic) - CLASS_TOPICS.indexOf(b.topic),
      )
      .map(({ topic, students }): ClassTopicView => ({
        topic,
        /* The bulb is lit by the true count; only the number shown is rounded */
        level: students / classSize >= alertShare ? 'alert' : 'watch',
        students: this.#exactCounts
          ? students
          : Math.max(minStudents, Math.floor(students / roundTo) * roundTo),
      }));
    const counts = this.#exactCounts ? 'exact' : 'atLeast';
    return { status: 'on', classSize, windowDays, minStudents, minPercent, counts, topics };
  }

  #digest(classId: string, topic: ClassTopic, playerId: string): string {
    return createHmac('sha256', this.#key).update(`${classId}\n${topic}\n${playerId}`).digest('hex');
  }

  /** Once a day, deletes the marks past their time */
  async #sweep(today: string): Promise<void> {
    if (this.#sweptOn === today) return;
    this.#sweptOn = today;
    await this.#repos.topicSignals.forgetBefore(dayOf(this.#now(), CLASS_TOPIC_RULES.retentionDays));
  }
}
