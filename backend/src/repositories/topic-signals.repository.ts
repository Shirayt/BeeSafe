/**
 * The class topics' marks (docs/class-topic-alerts.md): one row per class, topic and student, so a student counts
 * once however often she raises a topic. The student is kept only as `digest`, a keyed hash the service makes
 * (services/class-topics.service.ts), never her ID. No text of any message is kept: there is nowhere to keep it.
 */
export interface TopicSignal {
  classId: string;
  topic: string;
  /** Hex of a keyed hash of the class, the topic and the student. Never shown to anyone */
  digest: string;
  /** The day of the student's latest mark on the topic, YYYY-MM-DD */
  day: string;
}

export interface TopicCount {
  topic: string;
  /** Different students */
  students: number;
}

export interface TopicSignalsRepository {
  /** Keeps the mark: a new row, or the day of the one already there moved to `day` when it is later */
  note(signal: TopicSignal): Promise<void>;
  /** How many different students of the class have a mark on each topic on `since` (YYYY-MM-DD) or later */
  countSince(classId: string, since: string): Promise<TopicCount[]>;
  /** The class's marks on `since` or later: each topic with its student's digest, so the service can count only
      the students in the class now */
  listSince(classId: string, since: string): Promise<Pick<TopicSignal, 'topic' | 'digest'>[]>;
  /** Deletes the marks whose day is before `day`, and says how many */
  forgetBefore(day: string): Promise<number>;
}
