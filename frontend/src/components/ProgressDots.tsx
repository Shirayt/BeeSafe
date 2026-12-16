import { STAGE_COUNT, STAGES, type StageNumber } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';

/** The dots of the stages in the stage header: done, this one (`done` once it is finished), still to come */
export function ProgressDots({ stage, done = false }: { stage: StageNumber; done?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="path" role="img" aria-label={t('stage.progress', { n: stage, total: STAGE_COUNT })}>
      {STAGES.map(({ n }) => (
        <i
          key={n}
          className={n < stage || (n === stage && done) ? 'done' : n === stage ? 'on' : undefined}
          {...(n === stage && { 'data-current': '' })}
        />
      ))}
    </div>
  );
}
