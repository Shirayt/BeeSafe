import { STAGE_COUNT, type StageNumber } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useContent } from '../../../content/content.ts';
import { stagePath } from '../stage-pages.ts';

/** At the end of a stage: the way to the next one, with its name. Nothing after the last stage */
export function NextStageLink({ unitId, stage }: { unitId: string; stage: StageNumber }) {
  const { t } = useTranslation();
  const { data: stages } = useContent('stages');
  if (stage === STAGE_COUNT) return null;
  const next = (stage + 1) as StageNumber;
  return (
    <Link className="btn" to={stagePath(unitId, next)}>
      {t('progress.toNextStage', { n: next, name: stages[next - 1]?.name ?? '' })}
    </Link>
  );
}

/** At the end of a stage: back to the map */
export function MapLink() {
  const { t } = useTranslation();
  return (
    <Link className="btn alt tomap" to="/">
      {t('common.backToMap')}
    </Link>
  );
}
