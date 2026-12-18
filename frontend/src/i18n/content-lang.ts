import type { i18n as I18n } from 'i18next';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LANG } from './languages.ts';

/**
 * The language the API is asked for content in (units, the feed, the teacher's classes): the interface's. It is
 * part of each query's key, so a change of language fetches the content again, and each language keeps its own
 * cache entry
 */
export const contentLangOf = (i18n: I18n): string => i18n.resolvedLanguage ?? DEFAULT_LANG;

/** The content language in a component; it renders again when the language changes */
export function useContentLang(): string {
  const { i18n } = useTranslation();
  return contentLangOf(i18n);
}
