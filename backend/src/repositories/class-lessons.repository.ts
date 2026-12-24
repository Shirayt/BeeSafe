import type {
  LessonAgeGroup,
  LessonDuration,
  LessonSection,
  LessonTextSource,
  StageNumber,
} from '@beesafe/shared';
import type { LessonLang } from '../lessons/base-lesson.ts';

/** A lesson a teacher made for a class about a unit */
export interface ClassLesson {
  id: string;
  classId: string;
  unitId: string;
  lang: LessonLang;
  /** The base lesson it was made from, and its version then */
  baseLessonId: string;
  baseLessonVersion: number;
  duration: LessonDuration;
  ageGroup: LessonAgeGroup;
  focusStage: StageNumber | null;
  source: LessonTextSource;
  /** What wrote an adapted text, and from which prompt. Both `null` for a base text */
  model: string | null;
  promptVersion: number | null;
  /** Every section as it was created. An edit does not change it */
  generated: LessonSection[];
  /** The texts the teacher changed, by section ID */
  editedTexts: Record<string, string> | null;
  /** 1 for a new lesson, and one more with every change */
  revision: number;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
}

export type NewClassLesson = Omit<ClassLesson, 'id' | 'editedTexts' | 'revision' | 'createdAt' | 'updatedAt'>;

/** What making a lesson's text again replaces */
export type GeneratedClassLesson = Pick<
  ClassLesson,
  'generated' | 'source' | 'model' | 'promptVersion' | 'duration' | 'ageGroup'
>;

/** `conflict`: the lesson was changed since the revision the write started from, and nothing was written */
export type ClassLessonWrite =
  { status: 'saved'; lesson: ClassLesson } | { status: 'conflict' } | { status: 'not_found' };

/** It does not know which sections are locked: that is the service's rule */
export interface ClassLessonsRepository {
  create(input: NewClassLesson): Promise<ClassLesson>;
  /** A lesson of another class is `null`, like one that does not exist */
  find(classId: string, id: string): Promise<ClassLesson | null>;
  /** The class's lessons about the unit in `lang`, the newest first, at most `limit` */
  listByClassUnit(
    classId: string,
    unitId: string,
    lang: ClassLesson['lang'],
    limit: number,
  ): Promise<ClassLesson[]>;
  /** Replaces all the edited texts. Checked and written in one step, so of two writes at once only one is saved */
  saveEdits(
    classId: string,
    id: string,
    expectedRevision: number,
    editedTexts: Record<string, string>,
  ): Promise<ClassLessonWrite>;
  /** Replaces the sections, and drops the edits that were made to the old ones */
  replaceGenerated(
    classId: string,
    id: string,
    expectedRevision: number,
    generated: GeneratedClassLesson,
  ): Promise<ClassLessonWrite>;
}
