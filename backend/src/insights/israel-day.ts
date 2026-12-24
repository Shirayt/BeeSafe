/** Calendar days in Israel, as YYYY-MM-DD, and the number of days between two of them */
const DAY_MS = 24 * 60 * 60 * 1000;

const ISRAEL_DATE = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Jerusalem',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The day it is in Israel at `instant` (ISO 8601), as YYYY-MM-DD */
export function israelDay(instant: string): string {
  const parts = ISRAEL_DATE.formatToParts(new Date(instant));
  const part = (type: 'year' | 'month' | 'day') => parts.find((found) => found.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** The day as midnight UTC, where every day has 24 hours, so a clock change in Israel does not matter */
function utcTime(day: string): number {
  const [year = NaN, month = NaN, date = NaN] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date);
}

/** Whole calendar days from one YYYY-MM-DD to another; 0 when `toDay` is the earlier one */
export const daysBetween = (fromDay: string, toDay: string): number =>
  Math.max(0, Math.round((utcTime(toDay) - utcTime(fromDay)) / DAY_MS));

/** The Sunday that starts the week of a YYYY-MM-DD, as YYYY-MM-DD */
export function weekStart(day: string): string {
  const time = utcTime(day);
  return new Date(time - new Date(time).getUTCDay() * DAY_MS).toISOString().slice(0, 10);
}
