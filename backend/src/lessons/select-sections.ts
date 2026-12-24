/**
 * The sections of a base lesson that fit a duration and the game the lesson is about. A pure function: it does not
 * change the lesson.
 */
import type { LessonDuration, LessonSection, StageNumber } from '@beesafe/shared';
import type { BaseLesson } from './base-lesson.ts';

export interface LessonChoice {
  duration: LessonDuration;
  /** The stage whose practice is used. `null`: no stage stands out, so DEFAULT_FOCUS_STAGE */
  focusStage: StageNumber | null;
}

const DEFAULT_FOCUS_STAGE: StageNumber = 2;

export function selectLessonSections(
  lesson: Pick<BaseLesson, 'sections'>,
  { duration, focusStage }: LessonChoice,
): LessonSection[] {
  const focus = focusStage ?? DEFAULT_FOCUS_STAGE;
  return lesson.sections
    .filter(({ durations, stage }) => durations.includes(duration) && (stage === null || stage === focus))
    .map(({ id, type, title, audience, locked, minutes, text, fixedText }) => ({
      id,
      type,
      title,
      audience,
      locked,
      minutes,
      text,
      fixedText,
    }));
}
