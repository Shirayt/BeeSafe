/**
 * The Swarms of the ready-made units as the server sends them, for tests: read from the server's own content
 * (backend/content/<language>/swarms/<unit ID>.json), so what a test plays is what a student gets.
 */
import type { Swarm } from '@beesafe/shared';
import arabicMissingPackage from '../../../backend/legacy/data/ar/swarms/missing-package.json';
import arabicStranger from '../../../backend/legacy/data/ar/swarms/stranger.json';
import hebrewMissingPackage from '../../../backend/legacy/data/he/swarms/missing-package.json';
import hebrewStranger from '../../../backend/legacy/data/he/swarms/stranger.json';

type Lang = 'he' | 'ar';

const SWARMS: Record<string, Record<Lang, unknown>> = {
  stranger: { he: hebrewStranger, ar: arabicStranger },
  'missing-package': { he: hebrewMissingPackage, ar: arabicMissingPackage },
};

/** A ready-made unit's Swarm, in a language. The server has checked it against the template */
export function swarmOfReady(unitId: string, lang: Lang): Swarm {
  const found = SWARMS[unitId]?.[lang];
  if (!found) throw new Error(`No Swarm for "${unitId}" in ${lang}`);
  return found as Swarm;
}
