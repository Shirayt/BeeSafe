import { useEffect } from 'react';
import { useRecordVisit } from '../api/me.ts';

/** A date as YYYY-MM-DD in the player's own time zone, the day the streak counts */
export function localDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Counts today's visit for the streak, once when the page opens, as the old map did. The server counts a day
 * once, so a second request the same day (React runs effects twice in development) changes nothing
 */
export function useDailyVisit(): void {
  const { mutate } = useRecordVisit();
  useEffect(() => {
    mutate(localDate(new Date()));
  }, [mutate]);
}
