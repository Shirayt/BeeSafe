/**
 * The stylesheets as text, for usePageStyles. Each page names the ones it uses, in the order its HTML page
 * loaded them on the old site. Vite rewrites the font addresses in them, as in any CSS it builds.
 */
import base from './base.css?inline';
import effects from './effects.css?inline';
import stageHeader from './stage-header.css?inline';
import student from './student.css?inline';
import teacher from './teacher.css?inline';
import theme from './theme.css?inline';

export const sheets = { base, effects, stageHeader, student, teacher, theme };

/* The usual sets. A page adds its own sheet at the end, which may change the shared look */
export const STUDENT_PAGE = [base, student, theme] as const;
export const STAGE_PAGE = [base, student, theme, stageHeader] as const;
export const TEACHER_PAGE = [base, teacher, theme] as const;
