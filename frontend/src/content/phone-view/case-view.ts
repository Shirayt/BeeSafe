/**
 * The view the phone shows for a unit's phone case, in the language the unit comes in. The case arrives with the unit from
 * the server (UnitView.phoneCase); what the case leaves to the game (an app's name, QueenB's question, the date on the
 * phone) and the description a screen reader says for each picture are the game's, per language.
 */
import type { PhoneCase } from '@beesafe/shared';
import type { PhoneView } from '../types.ts';
import { buildPhoneView } from './build-phone-view.ts';
import { PHONE_VIEW_DEFAULTS } from './defaults.ts';
import arabicAlts from './picture-alts.ar.json';
import hebrewAlts from './picture-alts.he.json';

const ALTS: Record<'he' | 'ar', Record<string, string>> = { he: hebrewAlts, ar: arabicAlts };

/** The languages the phone has its own words in: any other gets Hebrew, as the other content sections do */
export const phoneViewLang = (lang: string): 'he' | 'ar' => (lang === 'ar' ? 'ar' : 'he');

export const viewOfCase = (phoneCase: PhoneCase, lang: string): PhoneView => {
  const own = phoneViewLang(lang);
  return buildPhoneView(phoneCase, ALTS[own], PHONE_VIEW_DEFAULTS[own]);
};
