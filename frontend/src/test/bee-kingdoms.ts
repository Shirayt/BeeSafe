/**
 * The Bee Kingdoms of the ready-made units as the server sends them, for tests: read from the server's own content
 * (backend/content/<language>/bee-kingdoms/<unit ID>.json), so what a test plays is what a student gets.
 */
import type { BeeKingdom } from '@beesafe/shared';
import arabicMissingPackage from '../../../backend/legacy/data/ar/bee-kingdoms/missing-package.json';
import arabicStranger from '../../../backend/legacy/data/ar/bee-kingdoms/stranger.json';
import hebrewMissingPackage from '../../../backend/legacy/data/he/bee-kingdoms/missing-package.json';
import hebrewStranger from '../../../backend/legacy/data/he/bee-kingdoms/stranger.json';

type Lang = 'he' | 'ar';

const KINGDOMS: Record<string, Record<Lang, unknown>> = {
  stranger: { he: hebrewStranger, ar: arabicStranger },
  'missing-package': { he: hebrewMissingPackage, ar: arabicMissingPackage },
};

/** A ready-made unit's Bee Kingdom, in a language. The server has checked it against the template */
export function beeKingdomOf(unitId: string, lang: Lang): BeeKingdom {
  const found = KINGDOMS[unitId]?.[lang];
  if (!found) throw new Error(`No Bee Kingdom for "${unitId}" in ${lang}`);
  return found;
}
