/**
 * The phone cases of the ready-made units as the server sends them, for tests: read from the server's own content
 * (backend/content/<language>/phone-cases/<unit ID>.json), so what a test plays is what a student gets.
 */
import type { PhoneCase } from '@beesafe/shared';
import { viewOfCase } from '../content/phone-view/case-view.ts';
import arabicMissingPackage from '../../../backend/legacy/data/ar/phone-cases/missing-package.json';
import arabicStranger from '../../../backend/legacy/data/ar/phone-cases/stranger.json';
import hebrewMissingPackage from '../../../backend/legacy/data/he/phone-cases/missing-package.json';
import hebrewStranger from '../../../backend/legacy/data/he/phone-cases/stranger.json';
import type { PhoneView } from '../content/types.ts';

type Lang = 'he' | 'ar';

const CASES: Record<string, Record<Lang, unknown>> = {
  stranger: { he: hebrewStranger, ar: arabicStranger },
  'missing-package': { he: hebrewMissingPackage, ar: arabicMissingPackage },
};

/** A ready-made unit's phone case, in a language. The server has checked it against the template */
export function phoneCaseOf(unitId: string, lang: Lang): PhoneCase {
  const found = CASES[unitId]?.[lang];
  if (!found) throw new Error(`No phone case for "${unitId}" in ${lang}`);
  return found as PhoneCase;
}

/** What the phone shows for it */
export const phoneViewOf = (unitId: string, lang: Lang): PhoneView =>
  viewOfCase(phoneCaseOf(unitId, lang), lang);
