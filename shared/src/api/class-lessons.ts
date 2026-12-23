/** A lesson a teacher gives in class about a unit: its sections, picked by how long the lesson is and by a game */
import type { StageNumber } from '../model/progress.ts';
import type { GenerationAgeGroup } from './generate.ts';

/** How long a lesson can be, in minutes */
export const LESSON_DURATIONS = [10, 15, 20] as const;
export type LessonDuration = (typeof LESSON_DURATIONS)[number];

/** The ages a lesson is written for: the same groups as a unit's */
export type LessonAgeGroup = GenerationAgeGroup;

export type LessonSectionType =
  'goal' | 'opening' | 'scenario' | 'practice' | 'discussion' | 'safety' | 'closing' | 'teacher_note';

/** Whether a lesson has the reviewed text as it is, or one adapted by AI to the class's age */
export type LessonTextSource = 'base' | 'adapted';

export interface LessonSection {
  id: string;
  type: LessonSectionType;
  title: string;
  /** Who the text is for: said to the class, or for the teacher alone */
  audience: 'class' | 'teacher';
  /** A locked section stays as it was written */
  locked: boolean;
  /** 0 for a section that takes no class time */
  minutes: number;
  text: string;
  /** Sentences shown after the text exactly as they were written: neither AI nor a teacher changes them. `null`: none */
  fixedText: string | null;
}

/* ===== /api/teacher/classes/:classId/lessons ===== */

/** The languages a lesson can be in */
export type ClassLessonLang = 'he' | 'ar';

/** The longest text a teacher may give a section */
export const LESSON_TEXT_MAX = 3000;

/** The longest request a teacher may write for a lesson */
export const LESSON_REQUEST_MAX = 300;

/** What a teacher chooses for a lesson. `focusStage`: the game it is about, or `null` when none stands out */
interface LessonChoices {
  duration: LessonDuration;
  ageGroup: LessonAgeGroup;
  focusStage: StageNumber | null;
}

/** A lesson with its merged texts: the teacher's edit of a section where there is one */
export interface ClassLessonView extends LessonChoices {
  id: string;
  unitId: string;
  lang: ClassLessonLang;
  source: LessonTextSource;
  /** After a create or a rewrite with a request: whether the AI's text was used. Otherwise `null` */
  requestApplied: boolean | null;
  /** Sent back with a change, which is refused when the lesson was changed since */
  revision: number;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
  sections: (LessonSection & { edited: boolean })[];
}

export type ClassLessonSummary = Pick<
  ClassLessonView,
  'id' | 'lang' | 'duration' | 'ageGroup' | 'focusStage' | 'createdAt' | 'updatedAt'
>;

/** GET ?unitId=&lang= */
export interface ClassLessonsQuery {
  unitId: string;
  lang: ClassLessonLang;
}

export interface ClassLessonsResponse {
  /** The class's lessons about the unit in the language that was asked for, the newest first */
  lessons: ClassLessonSummary[];
}

/** GET /availability?lang= */
export interface LessonAvailabilityQuery {
  lang: ClassLessonLang;
}

export interface LessonAvailabilityResponse {
  /** Whether a request can be written: there is a model to answer it */
  aiAvailable: boolean;
  /** The units assigned to the class that a lesson can be made about, with the ages there is one for */
  units: { unitId: string; ageGroups: LessonAgeGroup[] }[];
}

/** POST */
export interface CreateClassLessonRequest extends LessonChoices {
  unitId: string;
  lang: ClassLessonLang;
  /** What the teacher asks the AI for, in her own words. `null`: the lesson as it was written */
  request: string | null;
}

/** PATCH /:lessonId. All the edits by section ID: they replace the ones made before */
export interface EditClassLessonRequest {
  revision: number;
  texts: Record<string, string>;
}

/** POST /:lessonId/rewrite. The new text replaces the lesson's, with its edits. Its age, duration and game stay */
export interface RewriteClassLessonRequest {
  revision: number;
  /** `null`: a new wording only */
  request: string | null;
}
