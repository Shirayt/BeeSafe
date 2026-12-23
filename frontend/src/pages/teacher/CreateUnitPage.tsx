import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sky } from '../../components/SkyDecor.tsx';
import { TeacherHeader } from '../../components/TeacherHeader.tsx';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { TEACHER_PAGE } from '../../styles/sheets.ts';
import { DraftFlowV5 } from './create-unit/DraftFlowV5.tsx';
import createUnitCss from './create-unit/create-unit.css?inline';

const SHEETS = [...TEACHER_PAGE, createUnitCss];

/** /teacher/create-unit: a teacher makes a unit from a topic, reviews it, and previews the saved draft */
export function CreateUnitPage() {
  const { t } = useTranslation();
  /* A new unit starts the whole flow again: a new key forgets everything it held */
  const [run, setRun] = useState(0);
  usePageStyles(SHEETS);
  return (
    <>
      <title>{t('createUnit.pageTitle')}</title>
      <Sky />
      <TeacherHeader />
      <DraftFlowV5
        key={run}
        onNew={() => {
          setRun((previous) => previous + 1);
        }}
      />
    </>
  );
}
