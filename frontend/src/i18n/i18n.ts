/**
 * The interface texts (locales/he.json), with i18next. The language: ?lang= in the
 * address (and kept for the next visits), then the saved choice, then the browser's languages, then Hebrew. A
 * language the site does not have becomes Hebrew. <html lang dir> follow the language.
 *
 * In components: const { t } = useTranslation(); t('map.reset'), t('createUnit.classes', { count }).
 */
import i18next, { type i18n as I18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { chooseLang } from './choose-lang.ts';
import { DEFAULT_LANG, LOGIN_LANGS, PSEUDO_LANG, SUPPORTED_LANGS } from './languages.ts';
import ar from './locales/ar.json';
import en from './locales/en.json';
import he from './locales/he.json';
import { pseudoLocalize } from './pseudo.ts';

/** The texts of every language, by its code. Hebrew has all of them; the others have some (PARTIAL_LANGS) */
const LOCALES = { [DEFAULT_LANG]: he, ar, en };

export interface CreateI18nOptions {
  /** A fixed language, for tests. Without it the language is chosen (choose-lang.ts) */
  lng?: string;
}

/** Sets <html lang> and <html dir> to the language, so the page reads in its direction */
function applyToDocument(instance: I18n): void {
  const lang = instance.resolvedLanguage ?? DEFAULT_LANG;
  document.documentElement.lang = lang;
  document.documentElement.dir = instance.dir(lang);
}

/**
 * A new i18next set up for the site. The app makes one (main.tsx); each test can make its own.
 *
 * The language is fixed for the life of the page: another language is another visit
 * (?lang=). So the test language's texts are made only when it is the one shown, not on every visit
 */
export function createI18n({ lng = chooseLang() }: CreateI18nOptions = {}): I18n {
  const instance = i18next.createInstance();
  instance.use(initReactI18next);
  instance.on('languageChanged', () => {
    applyToDocument(instance);
  });
  void instance.init({
    lng,
    resources: {
      [DEFAULT_LANG]: { translation: he },
      ...(lng === PSEUDO_LANG && { [PSEUDO_LANG]: { translation: pseudoLocalize(he) } }),
    },
    supportedLngs: SUPPORTED_LANGS,
    fallbackLng: DEFAULT_LANG,
    nsSeparator: false,
    /* The resources are here, so init ends before the first render */
    initAsync: false,
    /* React escapes what it renders; escaping here too would show &amp; */
    interpolation: { escapeValue: false },
    saveMissing: true,
    missingKeyHandler: (langs, _namespace, key) => {
      console.error(`i18n: no text for "${key}" (${langs.join(', ')})`);
    },
  });
  return instance;
}

/**
 * The login page's own i18next, from the same locales/ files: it offers LOGIN_LANGS, also those the rest of the
 * site does not have yet, and its language changes only the page. It starts in the site's language (`lng`)
 */
export function createLoginI18n(lng: string): I18n {
  const instance = i18next.createInstance();
  const resources = Object.fromEntries(
    LOGIN_LANGS.map((lang) => [lang, { translation: { login: LOCALES[lang].login } }]),
  );
  void instance.init({
    lng,
    resources: {
      ...resources,
      ...(lng === PSEUDO_LANG && { [PSEUDO_LANG]: { translation: { login: pseudoLocalize(he.login) } } }),
    },
    fallbackLng: DEFAULT_LANG,
    nsSeparator: false,
    initAsync: false,
    interpolation: { escapeValue: false },
  });
  return instance;
}
