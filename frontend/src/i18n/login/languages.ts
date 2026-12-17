import i18next from 'i18next';
import he from '../locales/he.json';
import { PSEUDO_LANG } from '../languages.ts';
import { pseudoLocalize } from '../pseudo.ts';
import en from './en.json';
import ar from './ar.json';

// All Hebrew login strings are drafts awaiting team approval.
// Only login has these translations so far. Keep the rest of the site's language unchanged.
export const loginLanguages = ['he', 'ar', 'en'] as const;
export function loginI18n(language: string) {
  const instance = i18next.createInstance();
  const resource = (login: typeof he.login) => ({ translation: { login } });
  void instance.init({
    lng: language,
    fallbackLng: 'he',
    initAsync: false,
    interpolation: { escapeValue: false },
    resources: {
      he: resource(he.login),
      en: resource(en),
      ar: resource(ar),
      ...(language === PSEUDO_LANG && { [PSEUDO_LANG]: resource(pseudoLocalize(he.login)) }),
    },
  });
  return instance;
}
