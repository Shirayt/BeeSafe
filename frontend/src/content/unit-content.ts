import type { UnitViewV5 } from '@beesafe/shared';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { PSEUDO_LANG } from '../i18n/languages.ts';
import { pseudoLocalize } from '../i18n/pseudo.ts';

/**
 * A unit as a page shows it in `lang`. In the test language a ready-made unit is made pseudo whole; a unit a
 * teacher wrote is shown as written
 */
export const unitInLanguage = ({ unit, mine }: UnitViewV5, lang: string | undefined): UnitViewV5['unit'] =>
  lang === PSEUDO_LANG && !mine ? pseudoLocalize(unit) : unit;

/** The unit in the language of the interface (see unitInLanguage) */
export function useUnitContent(view: UnitViewV5): UnitViewV5['unit'] {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const { unit, mine } = view;
  return useMemo(() => unitInLanguage({ unit, mine }, lang), [unit, mine, lang]);
}
