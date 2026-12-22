import { unitDocument } from './unit-documents.ts';

export const timeMachineOf = (unitId: string, lang: 'he' | 'ar') => unitDocument(unitId, lang).s3;
