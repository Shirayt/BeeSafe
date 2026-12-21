import { unitDocument } from './unit-documents.ts';

export const swarmOfReady = (unitId: string, lang: 'he' | 'ar') => unitDocument(unitId, lang).s4;
