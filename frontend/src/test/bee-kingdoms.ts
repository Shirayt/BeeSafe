import { unitDocument } from './unit-documents.ts';

export const beeKingdomOf = (unitId: string, lang: 'he' | 'ar') => unitDocument(unitId, lang).s2;
