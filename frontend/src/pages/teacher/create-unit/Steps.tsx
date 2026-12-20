import { unitsV5Demo } from '../../../api/units-mode.ts';
import { useTranslation } from 'react-i18next';

/** The three steps at the top: done ones have a tick, the one shown is marked. On the last screen there are none */
export function Steps({ step }: { step: 1 | 2 | 3 | 4 }) {
  const { t } = useTranslation();
  if (step === 4) return <div className="steps" />;
  const names = [
    t('createUnit.steps.details'),
    t('createUnit.steps.review'),
    t(unitsV5Demo() ? 'createUnit.v5.preview' : 'createUnit.steps.assign'),
  ];
  return (
    <div className="steps">
      {names.map((name, i) => {
        const n = i + 1;
        return (
          <span key={name} className={`step ${n < step ? 'ok' : n === step ? 'on' : ''}`}>
            <i>{n < step ? '✓' : n}</i>
            {name}
          </span>
        );
      })}
    </div>
  );
}
