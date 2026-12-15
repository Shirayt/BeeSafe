import type { StoredUnit, UnitView } from '@beesafe/shared';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { PSEUDO_LANG } from '../i18n/languages.ts';
import { pseudoLocalize } from '../i18n/pseudo.ts';

/**
 * A unit as a page shows it in `lang`. In the test language a ready-made unit is made pseudo whole, as the old
 * site's Content made it; a unit a teacher wrote is shown as written, as there
 */
export const unitInLanguage = ({ unit, mine }: UnitView, lang: string | undefined): StoredUnit =>
  lang === PSEUDO_LANG && !mine ? pseudoLocalize(unit) : unit;

/** The unit in the language of the interface (see unitInLanguage) */
export function useUnitContent(view: UnitView): StoredUnit {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const { unit, mine } = view;
  return useMemo(() => unitInLanguage({ unit, mine }, lang), [unit, mine, lang]);
}
