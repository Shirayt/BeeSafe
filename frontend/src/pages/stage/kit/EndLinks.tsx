import { STAGE_COUNT, type StageNumber } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { MapCombsIcon } from '../../../components/icons.tsx';
import { useContent } from '../../../content/content.ts';
import { isUnitFinished } from '../../../lib/finished-units.ts';
import { useBee } from '../../../queenb/use-bee.ts';
import { certificatePath, stagePath } from '../stage-pages.ts';

/**
 * The way to the certificate, once the unit is finished: it shows when the last score is saved (the scores are
 * read again after a save), or at once when the switch that opens every stage is on
 */
export function CertificateLink({ unitId }: { unitId: string }) {
  const { t } = useTranslation();
  const { scores, player } = useBee();
  if (!isUnitFinished(scores, unitId) && !player.allStagesOpen) return null;
  return (
    <Link className="btn" to={certificatePath(unitId)}>
      {t('app.certificate.open')}
    </Link>
  );
}

/** At the end of a stage: the way to the next one, with its name. After the last stage, the way to the certificate */
export function NextStageLink({ unitId, stage }: { unitId: string; stage: StageNumber }) {
  const { t } = useTranslation();
  const { data: stages } = useContent('stages');
  if (stage === STAGE_COUNT) return <CertificateLink unitId={unitId} />;
  const next = (stage + 1) as StageNumber;
  return (
    <Link className="btn" to={stagePath(unitId, next)}>
      {t('progress.toNextStage', { n: next, name: stages[next - 1]?.name ?? '' })}
    </Link>
  );
}

/** At the end of a stage: back to the map. With the map's icon where the page asks for it (the certificate) */
export function MapLink({ withIcon = false }: { withIcon?: boolean }) {
  const { t } = useTranslation();
  return (
    <Link className="btn alt tomap" to="/">
      {withIcon && <MapCombsIcon />}
      {t('common.backToMap')}
    </Link>
  );
}
