/**
 * The class's topics: what the students of a class bring up with QueenB, as the teacher sees it. Only a topic's name
 * and how many students raised it reach the server and the teacher: never what was written, and never who wrote it
 * (docs/class-topic-alerts.md).
 */

/** The topics a message to QueenB can be about, one per ready-made unit */
export const CLASS_TOPICS = ['bullying', 'strangers', 'sharing', 'selfImage'] as const;
export type ClassTopic = (typeof CLASS_TOPICS)[number];

export const isClassTopic = (value: unknown): value is ClassTopic =>
  (CLASS_TOPICS as readonly unknown[]).includes(value);

/** The ready-made unit about each topic: what the teacher is offered to assign */
export const TOPIC_UNITS: Readonly<Record<ClassTopic, string>> = {
  bullying: 'bully',
  strangers: 'stranger',
  sharing: 'share',
  selfImage: 'feed',
};

/**
 * When a topic is shown to the teacher, and how. A topic is counted once per student, so one student who writes about
 * it many times is still one
 */
export const CLASS_TOPIC_RULES = {
  /** The days counted back from today, today included */
  windowDays: 14,
  /** A student's mark on a topic is deleted after this many days without a new one */
  retentionDays: 30,
  /**
   * The share of the class, in percent, a topic needs before it is shown at all: fewer students than that, and it is
   * hidden. Rounded up, and never below one student (minStudentsFor)
   */
  minPercent: 20,
  /** The share of the class from which a topic lights the red bulb (`alert`); below it, `watch` */
  alertShare: 0.25,
  /**
   * For a real class, counts are rounded down to a multiple of this ("at least 15"), so one more student does not
   * show; a count below roundTo is shown as "at least minStudents". Only the local demo (CLASS_TOPIC_EXACT_COUNTS)
   * shows exact counts
   */
  roundTo: 5,
} as const;

/**
 * How many students a topic needs in a class of `classSize`: minPercent of it, rounded up, at least 1. Whole-number
 * math, so 20% of 35 is 7 and not 8 (35 * 0.2 is 7.000000000000001)
 */
export const minStudentsFor = (classSize: number): number =>
  Math.max(1, Math.ceil((classSize * CLASS_TOPIC_RULES.minPercent) / 100));

/** How the counts are given: `exact` only in the local demo; `atLeast` (rounded down to roundTo) everywhere else */
export type TopicCounts = 'exact' | 'atLeast';

/** POST /api/me/topics: the topics of one message, found on the student's device. No text */
export interface RecordTopicsRequest {
  topics: ClassTopic[];
}

export type TopicLevel = 'alert' | 'watch';

export interface ClassTopicView {
  topic: ClassTopic;
  level: TopicLevel;
  /**
   * How many of the class's current students raised it in the window: exact when the response's `counts` is `exact`,
   * otherwise rounded down to CLASS_TOPIC_RULES.roundTo, and never below minStudents ("at least")
   */
  students: number;
}

/** GET /api/teacher/classes/:classId/topics */
export type ClassTopicsResponse =
  /** The feature is off on this server (CLASS_TOPIC_ALERTS) */
  | { status: 'off' }
  | {
      status: 'on';
      /** The active students of the class */
      classSize: number;
      windowDays: number;
      /** How many students a topic needs in this class to be shown (minStudentsFor classSize) */
      minStudents: number;
      /** That threshold as a share of the class, in percent (CLASS_TOPIC_RULES.minPercent) */
      minPercent: number;
      /** Whether each topic's `students` is exact or a rounded-down "at least" */
      counts: TopicCounts;
      /** The topics shown, the most raised first. Empty when none reached minStudents */
      topics: ClassTopicView[];
    };
