import { isRichUnit, type StageNumber, type StoredUnit } from '@beesafe/shared';
import { useEffect, useState } from 'react';
import { useContent } from '../../../content/content.ts';
import type { QueenBLines } from '../../../content/types.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import type { Expression } from '../../../queenb/drawing.ts';
import { QueenB } from '../../../queenb/QueenB.tsx';
import { useBuddyReport } from '../../../queenb/buddy/use-buddy.ts';
import { useBee } from '../../../queenb/use-bee.ts';

/* She speaks at the end a moment after it appears, as stage-progress.js did */
const ENDING_DELAY_MS = 350;

/** QueenB at the top of a stage's brief. A unit in the template has its own line for some stages */
export function QueenBOpening({ unit, stage }: { unit: StoredUnit; stage: StageNumber }) {
  const { data: lines, lang } = useContent('queenb');
  const langAttributes = useLangAttributes(lang);
  const { look } = useBee();
  const line =
    (isRichUnit(unit) ? undefined : lines.otherUnits.stageOpenings[stage]) ?? lines.stageOpenings[stage];
  return (
    <div className="qbb">
      <span className="qbb-bee">
        <QueenB look={look} expression="happy" />
      </span>
      <span className="qbb-say" {...langAttributes}>
        {line}
      </span>
    </div>
  );
}

type Tier = keyof QueenBLines['stageEndings'];

/* 3 stars and more, 1 star, and the rest (a stage without stars too) */
const tierOf = (stars: number): Tier => (stars >= 3 ? 'threeStars' : stars === 1 ? 'oneStar' : 'twoStars');
const EXPRESSIONS: Record<Tier, Expression> = { threeStars: 'joy', twoStars: 'wink', oneStar: 'happy' };

/**
 * QueenB at the top of a stage's end, with a line for how it went. The line is chosen once, when the end appears;
 * she wears what the player has just put on her from the unlock dialog
 */
export function QueenBEnding({ stars = 0 }: { stars?: number }) {
  const { data: lines, lang } = useContent('queenb');
  const langAttributes = useLangAttributes(lang);
  const { look } = useBee();
  const tier = tierOf(stars);
  const report = useBuddyReport();
  /* The bee says the stage is finished, as the old page's qb-end event told her */
  useEffect(() => {
    report({ type: 'finished' });
  }, [report]);
  const [pick] = useState(() => Math.random());
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setShown(true);
    }, ENDING_DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  if (!shown) return null;
  const options = lines.stageEndings[tier];
  return (
    <div className="qbb qbe">
      <span className="qbb-bee">
        <QueenB look={look} expression={EXPRESSIONS[tier]} />
      </span>
      <span className="qbb-say" {...langAttributes}>
        {options[Math.floor(pick * options.length)]}
      </span>
    </div>
  );
}
