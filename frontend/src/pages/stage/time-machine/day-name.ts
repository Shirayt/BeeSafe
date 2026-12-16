import { DEFAULT_LANG, PSEUDO_LANG } from '../../../i18n/languages.ts';

/** Day 1 is Sunday, as in the content. A day outside 1–7 gives `other` (a day of a unit's own calendar) */
export function dayNameOf(lang: string, day: number, other: (day: number) => string): string {
  if (!Number.isInteger(day) || day < 1 || day > 7) return other(day);
  /* The test language has no days of its own: the days are Hebrew, as the content under it is */
  const locale = lang === PSEUDO_LANG ? DEFAULT_LANG : lang;
  /* 1 January 2023 was a Sunday; UTC, so the player's time zone cannot move it to another day */
  return new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2023, 0, day));
}
