import { STAGE_COUNT } from '@beesafe/shared';
import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useTimeouts } from '../../../hooks/use-timeouts.ts';
import { useFormat } from '../../../i18n/format.ts';
import { canvasToPng, downloadBlob } from '../../../lib/download.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { MapLink } from '../kit/EndLinks.tsx';
import { QueenBEnding } from '../kit/QueenBLines.tsx';
import {
  CERTIFICATE_FONTS,
  CERTIFICATE_HEIGHT,
  CERTIFICATE_WIDTH,
  drawCertificate,
  type CertificateTexts,
} from './certificate.ts';

/* The name field is focused a moment after the certificate appears, as the old page did */
const FOCUS_NAME_MS = 400;
const NAME_MAX_LENGTH = 28;
const DATE_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'numeric', year: 'numeric' };

/** How the game went, for the line under the title */
export interface GameResult {
  pairs: number;
  tries: number;
  /** Seconds left on the clock; 0 after the time was up */
  secondsLeft: number;
}

export interface CertificateSectionProps {
  unitTitle: string;
  skills: readonly string[];
  /** The stage's XP, with the bonus for the time left */
  xp: number;
  result: GameResult;
  onPlayAgain: () => void;
}

/** Loads the fonts the certificate is drawn in, with its own letters; if they fail, the browser draws in others */
async function loadFonts(sample: string) {
  try {
    await document.fonts.ready;
    await Promise.all(CERTIFICATE_FONTS.map((font) => document.fonts.load(font, sample)));
  } catch {
    /* Drawn in a fallback font */
  }
}

/**
 * The end of stage 5 (#cert): QueenB, the result, the name form and the certificate drawn with the name, to
 * download. If the browser cannot make the file, the image is shown with how to save it (#saved)
 */
export function CertificateSection({ unitTitle, skills, xp, result, onPlayAgain }: CertificateSectionProps) {
  const { t, i18n } = useTranslation();
  const format = useFormat();
  const sound = useSound();
  const timeouts = useTimeouts();
  const nameRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [drawn, setDrawn] = useState(false);
  const [fallbackImage, setFallbackImage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      nameRef.current?.focus();
    }, FOCUS_NAME_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  const draw = async (who: string) => {
    const texts: CertificateTexts = {
      title: t('memory.cert.title'),
      certify: t('memory.cert.certify'),
      completed: t('memory.cert.completed', { count: STAGE_COUNT, unit: unitTitle }),
      stages: t('memory.cert.stages'),
      date: t('memory.cert.date', { date: format.date(new Date(), DATE_FORMAT) }),
      xp: t('memory.cert.xp', { xp }),
      demo: t('memory.cert.demo'),
    };
    await loadFonts(`${texts.title} ${who}`);
    const context = canvasRef.current?.getContext('2d');
    if (!context) return false;
    drawCertificate(context, { name: who, skills, stageCount: STAGE_COUNT, texts, dir: i18n.dir() });
    return true;
  };

  const create = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const who = name.trim();
    if (!who) {
      setError(t('memory.cert.nameNeeded'));
      nameRef.current?.focus();
      sound.chirp(220, 0.15, 'sawtooth');
      return;
    }
    setError('');
    void draw(who).then((done) => {
      if (!done) return;
      setDrawn(true);
      sound.chirp(880, 0.15);
      timeouts.after(() => {
        sound.chirp(1320, 0.25);
      }, 120);
    });
  };

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    sound.chirp(700, 0.1);
    const fileName = `${t('memory.cert.fileName', { name: name.trim() || 'BeeSafe' })}.png`;
    canvasToPng(canvas)
      .then((png) => {
        downloadBlob(png, fileName);
      })
      .catch((cause: unknown) => {
        console.warn('Could not download the certificate, showing the image:', cause);
        setFallbackImage(canvas.toDataURL('image/png'));
      });
  };

  return (
    <section className="cert box on" id="cert">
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
      <form className="nameform" id="nameform" noValidate onSubmit={create}>
        <input
          ref={nameRef}
          type="text"
          id="name"
          value={name}
          maxLength={NAME_MAX_LENGTH}
          placeholder={t('memory.cert.yourName')}
          aria-label={t('memory.cert.yourName')}
          autoComplete="given-name"
          aria-invalid={error ? true : undefined}
          aria-describedby="err"
          onChange={(event) => {
            setName(event.target.value);
          }}
        />
        <button className="btn" type="submit">
          {drawn ? t('memory.cert.updateName') : t('memory.cert.create')}
        </button>
        <div className="err" id="err" aria-live="polite">
          {error}
        </div>
      </form>
      <div className={drawn ? 'canvas-wrap on' : 'canvas-wrap'} id="cwrap">
        <canvas
          ref={canvasRef}
          id="cv"
          width={CERTIFICATE_WIDTH}
          height={CERTIFICATE_HEIGHT}
          role="img"
          aria-label={t('memory.cert.label')}
        />
      </div>
      <div className={fallbackImage ? 'saved on' : 'saved'} id="saved">
        <b>{t('memory.cert.ready')}</b> <span>{t('memory.cert.saveHelp')}</span>
        {fallbackImage && <img src={fallbackImage} alt={t('memory.cert.imageAlt')} />}
      </div>
      <div className="done" id="certBtns" hidden={!drawn}>
        <button type="button" className="btn" id="dl" onClick={download}>
          {t('memory.cert.download')}
        </button>
        <button type="button" className="btn alt" id="again" onClick={onPlayAgain}>
          {t('stage.playAgain')}
        </button>
        <MapLink />
      </div>
    </section>
  );
}
