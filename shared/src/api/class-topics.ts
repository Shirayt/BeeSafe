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
  /** Fewer students than this on a topic, and it is not shown at all: too few to hide who they are */
  minStudents: 5,
  /** A smaller class gets no topics: with so few students, a number could point at one of them */
  minClassSize: 10,
  /** The share of the class from which a topic lights the red bulb (`alert`); below it, `watch` */
  alertShare: 0.25,
  /**
   * For a real class, counts are rounded down to a multiple of this ("at least 15"), so one more student does not
   * show. Only the local demo (CLASS_TOPIC_EXACT_COUNTS) shows exact counts
   */
  roundTo: 5,
} as const;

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
   * otherwise rounded down to CLASS_TOPIC_RULES.roundTo ("at least")
   */
  students: number;
}

/** GET /api/teacher/classes/:classId/topics */
export type ClassTopicsResponse =
  /** The feature is off on this server (CLASS_TOPIC_ALERTS) */
  | { status: 'off' }
  /** The class is too small to show anything without pointing at a student */
  | { status: 'tooSmall'; classSize: number; minClassSize: number }
  | {
      status: 'on';
      /** The active students of the class */
      classSize: number;
      windowDays: number;
      minStudents: number;
      /** Whether each topic's `students` is exact or a rounded-down "at least" */
      counts: TopicCounts;
      /** The topics shown, the most raised first. Empty when none reached minStudents */
      topics: ClassTopicView[];
    };
