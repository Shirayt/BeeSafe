/**
 * The language of the teacher pages: ?lang= in the address, then what the teacher chose, then the site's language.
 * The test language, when the site is in it, stays. The layout and the route loaders both ask here, so a page's data
 * is loaded in the language it is shown in
 */
import { keepTeacherLang, readTeacherLang } from '../lib/teacher-preferences.ts';
import { matchLang } from './choose-lang.ts';
import { DEFAULT_LANG, PSEUDO_LANG, TEACHER_LANGS } from './languages.ts';

const offered = (lang: string | null | undefined) =>
  TEACHER_LANGS.find((teacherLang) => teacherLang === lang);

export function teacherLangFor(playerId: string, siteLang: string): string {
  if (siteLang === PSEUDO_LANG) return PSEUDO_LANG;
  const asked = offered(matchLang(new URLSearchParams(window.location.search).get('lang')));
  if (asked) {
    keepTeacherLang(playerId, asked);
    return asked;
  }
  return offered(readTeacherLang(playerId)) ?? offered(siteLang) ?? DEFAULT_LANG;
}
