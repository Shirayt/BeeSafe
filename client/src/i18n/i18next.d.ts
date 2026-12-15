// The keys of the interface texts, as types: t('no.such.key') is a type error, and so is a missing value
import 'i18next';
import type he from './locales/he.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof he };
    /* Keys never name a namespace, so a ':' in a key is just a character */
    nsSeparator: false;
  }
}
