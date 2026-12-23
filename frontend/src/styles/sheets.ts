/**
 * The stylesheets as text, for usePageStyles. Each page names the ones it uses, in the order
 * their rules count on. Vite rewrites the font addresses in them, as in any CSS it builds.
 */
import base from './base.css?inline';
import effects from './effects.css?inline';
import honeyButton from './honey-button.css?inline';
import says from './says.css?inline';
import skyScope from './sky-scope.css?inline';
import sky from './sky.css?inline';
import stageHeader from './stage-header.css?inline';
import student from './student.css?inline';
import teacher from './teacher.css?inline';
import theme from './theme.css?inline';

export const sheets = {
  base,
  effects,
  honeyButton,
  says,
  sky,
  skyScope,
  stageHeader,
  student,
  teacher,
  theme,
};

/* The usual sets. A page adds its own sheet at the end, which may change the shared look */
export const STUDENT_PAGE = [base, student, theme] as const;
/* The teacher pages: under the sky of the home page, in its colours, with its honey buttons */
export const TEACHER_PAGE = [base, teacher, theme, sky, skyScope, honeyButton] as const;
/* The student pages under the sky: the map, the login, QueenB's welcome and the settings */
export const SKY_PAGE = [...STUDENT_PAGE, sky] as const;
