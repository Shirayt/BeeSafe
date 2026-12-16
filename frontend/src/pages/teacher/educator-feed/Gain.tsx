import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFormat } from '../../../i18n/format.ts';

/** The share of students who spot a sign before and after a unit, as two numbers and a bar that grows */
export function Gain({ gain: [before, after] }: { gain: readonly [number, number] }) {
  const { t } = useTranslation();
  const format = useFormat();
  /* The bar starts empty and grows on the next frame, which the CSS animates */
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setGrown(true);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);
  const percent = (value: number) => format.number(value / 100, { style: 'percent' });
  return (
    <div className="gain">
      <span dir="ltr">{percent(before)}</span>
      <span
        className="tr"
        role="img"
        aria-label={t('educatorFeed.gain', { before: percent(before), after: percent(after) })}
      >
        <i style={grown ? { width: `${String(after)}%` } : undefined} />
        <s style={{ width: `${String(before)}%` }} />
      </span>
      <span dir="ltr" className="up">
        {percent(after)}
      </span>
    </div>
  );
}
