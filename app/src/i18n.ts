import i18next from 'i18next';
import { locales } from './legacy';

/* The interface texts come from locales/he.js, the same file the current site uses */
export const LANG = 'he';

const i18n = i18next.createInstance();
void i18n.init({
  lng: LANG,
  resources: { [LANG]: { translation: locales } },
  // React escapes what it renders. Keys that end in Html are rendered as HTML, and escape their values (tHtml)
  interpolation: { escapeValue: false },
  initAsync: false,
});

export const t = (key: string, values?: Record<string, unknown>): string => i18n.t(key, values);

/* For keys that end in Html: the values are escaped, the markup in the text stays */
export const tHtml = (key: string, values?: Record<string, unknown>): string =>
  i18n.t(key, { ...values, interpolation: { escapeValue: true } });

/* Day 1 is Sunday, as in the content files */
export const dayName = (day: number): string =>
  day >= 1 && day <= 7
    ? new Intl.DateTimeFormat(LANG, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2023, 0, day))
    : t('stage3.room.dayNumber', { day });

export const formatList = (items: string[]): string => new Intl.ListFormat(LANG).format(items);
