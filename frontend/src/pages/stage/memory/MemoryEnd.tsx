import { useTranslation } from 'react-i18next';
import { CertificateLink, MapLink } from '../kit/EndLinks.tsx';
import { QueenBEnding } from '../kit/QueenBLines.tsx';

/** How the game went, for the line under the title */
export interface GameResult {
  pairs: number;
  tries: number;
  /** Seconds left on the clock; 0 after the time was up */
  secondsLeft: number;
}

export interface MemoryEndProps {
  unitId: string;
  unitTitle: string;
  result: GameResult;
  onPlayAgain: () => void;
}

/** The end of the memory game (#cert): QueenB, how it went, and the way to the certificate, which has its own page */
export function MemoryEnd({ unitId, unitTitle, result, onPlayAgain }: MemoryEndProps) {
  const { t } = useTranslation();
  return (
    <section className="brief box" id="cert">
      <QueenBEnding />
      <span className="demo">{t('memory.cert.unitDone')}</span>
      <h2>{t('memory.cert.finished', { title: unitTitle })}</h2>
      <p id="certSub">
        {result.secondsLeft
          ? t('memory.cert.resultWithTime', {
              pairs: result.pairs,
              tries: result.tries,
              count: result.secondsLeft,
            })
          : t('memory.cert.result', { pairs: result.pairs, tries: result.tries })}
      </p>
      <div className="done" id="certBtns">
        <CertificateLink unitId={unitId} />
        <button type="button" className="btn alt" id="again" onClick={onPlayAgain}>
          {t('stage.playAgain')}
        </button>
        <MapLink />
      </div>
    </section>
  );
}
