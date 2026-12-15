import type { StageText } from '../types.ts';

/* The stages, in order, as people see them: legacy/js/content/he/units.js (Content.stages) */
export const stages: readonly StageText[] = [
  { name: 'תיק החקירה', game: 'חקירה בטלפון', goal: 'הבנת הבעיה' },
  { name: 'ממלכת הדבורה', game: 'משחק פלטפורמה', goal: 'דרכי זיהוי' },
  { name: 'מכונת הזמן', game: 'לעצור בזמן', goal: 'התמודדות' },
  { name: 'נחיל העזרה', game: 'משחק נחיל', goal: 'תפקיד הסביבה' },
  { name: 'סיכום ותעודה', game: 'זיכרון נגד השעון', goal: 'סיכום' },
];
