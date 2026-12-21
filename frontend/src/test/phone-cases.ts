import { viewOfCase } from '../content/phone-view/case-view.ts';
import { unitDocument } from './unit-documents.ts';

export const phoneCaseOf = (unitId: string, lang: 'he' | 'ar') => unitDocument(unitId, lang).s1;

export const phoneViewOf = (unitId: string, lang: 'he' | 'ar') => viewOfCase(phoneCaseOf(unitId, lang), lang);
