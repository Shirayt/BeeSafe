import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { PSEUDO_LANG } from './languages.ts';

/** The locale for Intl. Intl does not know the test language, so its dates and numbers are in English, as on the old site */
export const intlLocale = (lang: string): string => (lang === PSEUDO_LANG ? 'en' : lang);

export interface Format {
  date: (date: Date, options?: Intl.DateTimeFormatOptions) => string;
  number: (value: number, options?: Intl.NumberFormatOptions) => string;
  list: (items: readonly string[], options?: Intl.ListFormatOptions) => string;
}

/** Dates, numbers and lists in the page's language (I18n.formatDate, formatNumber and formatList on the old site) */
export function useFormat(): Format {
  const { i18n } = useTranslation();
  const locale = intlLocale(i18n.resolvedLanguage ?? i18n.language);
  return useMemo(
    () => ({
      date: (date, options) => new Intl.DateTimeFormat(locale, options).format(date),
      number: (value, options) => new Intl.NumberFormat(locale, options).format(value),
      list: (items, options) => new Intl.ListFormat(locale, options).format(items),
    }),
    [locale],
  );
}
