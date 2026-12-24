import type { StageNumber } from '@beesafe/shared';
import { useContent } from '../../../content/content.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { QueenB } from '../../../queenb/QueenB.tsx';
import { useBee } from '../../../queenb/use-bee.ts';
import { useEndingLine } from './ending-line.ts';
import { useStageLines } from './stage-lines.ts';

/** QueenB at the top of a stage's brief: the stage's own `opening`, or her general line for the stage */
export function QueenBOpening({ stage }: { stage: StageNumber }) {
  const { data: lines, lang } = useContent('queenb');
  const langAttributes = useLangAttributes(lang);
  const { look } = useBee();
  const line = useStageLines()?.opening ?? lines.stageOpenings[stage];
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

/**
 * QueenB at the top of a stage's end, with a line for how it went. The line is chosen once, when the end appears;
 * she wears what the player has just put on her from the unlock dialog
 */
export function QueenBEnding({ stars = 0 }: { stars?: number }) {
  const { look } = useBee();
  const { line, langAttributes, expression } = useEndingLine(stars);
  if (line === null) return null;
  return (
    <div className="qbb qbe">
      <span className="qbb-bee">
        <QueenB look={look} expression={expression} />
      </span>
      <span className="qbb-say" {...langAttributes}>
        {line}
      </span>
    </div>
  );
}
