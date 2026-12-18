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

/** Where the chosen language is kept between visits */
export const LANG_STORAGE_KEY = 'sqLang';
