import type { StoredUnit, UnitView } from '@beesafe/shared';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { PSEUDO_LANG } from '../i18n/languages.ts';
import { pseudoLocalize } from '../i18n/pseudo.ts';

/**
 * A unit as the page shows it. In the test language a ready-made unit is made pseudo whole, as the old site's
 * Content made it; a unit a teacher wrote is shown as written, as there
 */
export function useUnitContent({ unit, mine }: UnitView): StoredUnit {
  const { i18n } = useTranslation();
  const pseudo = i18n.resolvedLanguage === PSEUDO_LANG && !mine;
  return useMemo(() => (pseudo ? pseudoLocalize(unit) : unit), [pseudo, unit]);
}
