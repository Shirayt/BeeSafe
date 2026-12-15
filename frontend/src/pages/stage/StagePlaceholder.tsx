import { useTranslation } from 'react-i18next';
import { StageHeader } from '../../components/StageHeader.tsx';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { STAGE_PAGE } from '../../styles/sheets.ts';
import type { StagePageProps } from './stage-page-props.ts';

const TITLES = {
  1: 'stage1.pageTitle',
  2: 'stage2.pageTitle',
  3: 'stage3.pageTitle',
  4: 'stage4.pageTitle',
  5: 'stage5.pageTitle',
} as const;

/** What a stage shows until its page is ported (phase 7): its header, with the unit, and nothing to play */
export function StagePlaceholder({ unit, stage }: StagePageProps) {
  const { t } = useTranslation();
  usePageStyles(STAGE_PAGE);
  return (
    <>
      <title>{t(TITLES[stage])}</title>
      <StageHeader unit={unit} stage={stage} xp={0} />
      <main className="box">
        <p>{t('app.notPortedYet')}</p>
      </main>
    </>
  );
}
