/**
 * The Time Machines of the ready-made units as the server sends them, for tests: read from the server's own content
 * (backend/content/<language>/time-machines/<unit ID>.json), so what a test plays is what a student gets.
 */
import type { TimeMachine } from '@beesafe/shared';
import arabicMissingPackage from '../../../backend/legacy/data/ar/time-machines/missing-package.json';
import arabicStranger from '../../../backend/legacy/data/ar/time-machines/stranger.json';
import hebrewMissingPackage from '../../../backend/legacy/data/he/time-machines/missing-package.json';
import hebrewStranger from '../../../backend/legacy/data/he/time-machines/stranger.json';

type Lang = 'he' | 'ar';

const MACHINES: Record<string, Record<Lang, unknown>> = {
  stranger: { he: hebrewStranger, ar: arabicStranger },
  'missing-package': { he: hebrewMissingPackage, ar: arabicMissingPackage },
};

/** A ready-made unit's Time Machine, in a language. The server has checked it against the template */
export function timeMachineOf(unitId: string, lang: Lang): TimeMachine {
  const found = MACHINES[unitId]?.[lang];
  if (!found) throw new Error(`No Time Machine for "${unitId}" in ${lang}`);
  return found as TimeMachine;
}
