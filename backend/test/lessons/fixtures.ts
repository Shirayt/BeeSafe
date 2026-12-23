import { readFileSync } from 'node:fs';
import type { BaseLesson } from '../../src/lessons/base-lesson.ts';

const FILE = new URL('../../content/he/lessons/stranger.json', import.meta.url);

/** A new copy of the bundled lesson, so a test may change it. The first base-lesson test checks that it is valid */
export const strangerLesson = (): BaseLesson => JSON.parse(readFileSync(FILE, 'utf8')) as BaseLesson;
