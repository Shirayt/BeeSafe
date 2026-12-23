/** A lesson a teacher gives in class about a unit: its sections, picked by how long the lesson is and by a game */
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
}
