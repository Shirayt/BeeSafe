import { DEFAULT_LANG } from '@beesafe/shared';

export { DEFAULT_LANG };

/**
 * The test language (pseudo-localization): every Hebrew text becomes Latin letters, 30% longer and inside [ ],
 * left to right. It shows text left in the code, text that is cut off and layout that does not turn around
 */
export const PSEUDO_LANG = 'en-XA';

/** Arabic: its interface texts are in locales/ar.json. Content it does not have yet is shown in Hebrew */
export const ARABIC = 'ar';

/** The languages the site can be shown in */
export const SUPPORTED_LANGS = [DEFAULT_LANG, ARABIC, PSEUDO_LANG] as const;

/**
 * Languages with only some of the texts so far, in locales/<lang>.json like the rest. A missing text is shown in
 * Hebrew, so a language joins SUPPORTED_LANGS only when all of its texts are there (as Arabic has). Until then it is
 * offered only on the login page, whose texts it has
 */
export const PARTIAL_LANGS = ['en'] as const;

/** The languages the login page offers: the site's own, then those with only the login texts */
export const LOGIN_LANGS = [DEFAULT_LANG, ARABIC, ...PARTIAL_LANGS] as const;

/**
 * The languages a teacher can choose for the teacher pages. English joins them when those pages have all their texts
 * in it
 */
export const TEACHER_LANGS = [DEFAULT_LANG, ARABIC] as const;

/** Where the chosen language is kept between visits */
export const LANG_STORAGE_KEY = 'sqLang';
