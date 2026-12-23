import { readFileSync } from 'node:fs';
import type { LessonAgeGroup } from '@beesafe/shared';
import type { BaseLesson } from '../../src/lessons/base-lesson.ts';

/** A new copy of a bundled lesson, so a test may change it. The first base-lesson tests check that each is valid */
export const strangerLesson = (ageGroup: LessonAgeGroup = '13-15'): BaseLesson =>
  JSON.parse(
    readFileSync(new URL(`../../content/he/lessons/stranger.${ageGroup}.json`, import.meta.url), 'utf8'),
  ) as BaseLesson;
