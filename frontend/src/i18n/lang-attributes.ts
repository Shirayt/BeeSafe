import { useTranslation } from 'react-i18next';
import { PSEUDO_LANG } from './languages.ts';

export type LangAttributes = { lang: string; dir: 'ltr' | 'rtl' } | Record<string, never>;

/**
 * lang and dir for a part written in another language than the page (content with no translation yet, a Hebrew
 * unit on an English page), so a screen reader reads it in its language and it is written in its direction
 * (WCAG 3.1.2). In the page's language, and in the test language, where all content is made pseudo: none.
 * Spread them on the element: <h1 {...useLangAttributes(unit.lang)}>
 */
export function useLangAttributes(partLang: string | undefined): LangAttributes {
  const { i18n } = useTranslation();
  const pageLang = i18n.resolvedLanguage;
  if (!partLang || partLang === pageLang || pageLang === PSEUDO_LANG) return {};
  return { lang: partLang, dir: i18n.dir(partLang) };
}
