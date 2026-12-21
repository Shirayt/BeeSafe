import { parseUnitV5 } from '@beesafe/shared';
import strangerAr from '../../../backend/content/ar/v5-units/stranger.json';
import strangerHe from '../../../backend/content/he/v5-units/stranger.json';
import deliveryAr from './fixtures/missing-package.ar.json';
import deliveryHe from './fixtures/missing-package.he.json';

const documents: Record<string, Record<'he' | 'ar', unknown>> = {
  stranger: { he: strangerHe, ar: strangerAr },
  'missing-package': { he: deliveryHe, ar: deliveryAr },
};

export function unitDocument(unitId: string, lang: 'he' | 'ar') {
  const parsed = parseUnitV5(documents[unitId]?.[lang]);
  if (!parsed.ok) throw new Error('Invalid unit fixture for ' + unitId + '/' + lang);
  return parsed.unit;
}
