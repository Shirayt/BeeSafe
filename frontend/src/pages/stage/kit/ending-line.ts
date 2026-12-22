import { useEffect, useState } from 'react';
import { useContent } from '../../../content/content.ts';
import type { QueenBLines } from '../../../content/types.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import type { Expression } from '../../../queenb/drawing.ts';
import { useBuddyReport } from '../../../queenb/buddy/use-buddy.ts';

/* She speaks at the end a moment after it appears */
const ENDING_DELAY_MS = 350;

type Tier = keyof QueenBLines['stageEndings'];

/* 3 stars and more, 1 star, and the rest (a stage without stars too) */
const tierOf = (stars: number): Tier => (stars >= 3 ? 'threeStars' : stars === 1 ? 'oneStar' : 'twoStars');
const EXPRESSIONS: Record<Tier, Expression> = { threeStars: 'joy', twoStars: 'wink', oneStar: 'happy' };

/**
 * QueenB's line at the end of a stage, or of a unit (the certificate page), for how it went: chosen once, and said a
 * moment after the end appears (`line` is null until then). It also tells her chat bee that the stage is finished
 */
export function useEndingLine(stars = 0) {
  const { data: lines, lang } = useContent('queenb');
  const langAttributes = useLangAttributes(lang);
  const tier = tierOf(stars);
  const report = useBuddyReport();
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
  const options = lines.stageEndings[tier];
  return {
    line: shown ? (options[Math.floor(pick * options.length)] ?? null) : null,
    langAttributes,
    expression: EXPRESSIONS[tier],
  };
}
