/**
 * The interface texts (locales/he.json, and locales/ar.json for Arabic), with i18next. The language: ?lang= in the
 * address (and kept for the next visits), then the saved choice, then the browser's languages, then Hebrew. A
 * language the site does not have becomes Hebrew. <html lang dir> follow the language.
 *
 * In components: const { t } = useTranslation(); t('map.reset'), t('createUnit.classes', { count }).
 */
import i18next, { type i18n as I18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { chooseLang } from './choose-lang.ts';
import { intlLocale } from './format.ts';
import {
  ARABIC,
  DEFAULT_LANG,
  LOGIN_LANGS,
  PSEUDO_LANG,
  SUPPORTED_LANGS,
  TEACHER_LANGS,
} from './languages.ts';
import ar from './locales/ar.json';
import en from './locales/en.json';
import he from './locales/he.json';
import { pseudoLocalize } from './pseudo.ts';

/** The texts of every language, by its code. Hebrew and Arabic have all of them; the others have some (PARTIAL_LANGS) */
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

/** The settings and the number format the site's i18next and the teacher pages' share. The test language has its
 * texts made only when it is the one shown, not on every visit */
function setUp(instance: I18n, lng: string, supportedLngs: readonly string[]): I18n {
  void instance.init({
    lng,
    resources: {
      [DEFAULT_LANG]: { translation: he },
      [ARABIC]: { translation: ar },
      ...(lng === PSEUDO_LANG && { [PSEUDO_LANG]: { translation: pseudoLocalize(he) } }),
    },
    supportedLngs,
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
  /* {{xp, number}} in Arabic: the digits 0–9, as useFormat writes them (format.ts) */
  instance.services.formatter?.addCached(
    'number',
    (lang: string | undefined, options: Intl.NumberFormatOptions) => {
      const formatter = new Intl.NumberFormat(lang === ARABIC ? intlLocale(lang) : lang, options);
      return (value: number) => formatter.format(value);
    },
  );
  return instance;
}

/**
 * A new i18next set up for the site. The app makes one (main.tsx); each test can make its own.
 *
 * The language is chosen when the page opens. The login and account page can change it to Hebrew or Arabic while
 * the page is open; the test language is only ever chosen when the page opens (?lang=)
 */
export function createI18n({ lng = chooseLang() }: CreateI18nOptions = {}): I18n {
  const instance = i18next.createInstance();
  instance.use(initReactI18next);
  instance.on('languageChanged', () => {
    applyToDocument(instance);
  });
  return setUp(instance, lng, SUPPORTED_LANGS);
}

/**
 * The teacher pages' own i18next, with the site's texts: the language a teacher chooses there changes only those
 * pages. It does not touch <html>; TeacherLayout does, while the pages are shown
 */
export function createTeacherI18n(lng: string): I18n {
  return setUp(i18next.createInstance(), lng, [...TEACHER_LANGS, PSEUDO_LANG]);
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
