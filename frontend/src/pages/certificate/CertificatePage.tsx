import { STAGE_COUNT } from '@beesafe/shared';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { unitQuery } from '../../api/units.ts';
import { StudentHeader } from '../../components/StudentHeader.tsx';
import { useContent } from '../../content/content.ts';
import { useUnitContent } from '../../content/unit-content.ts';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { useTimeouts } from '../../hooks/use-timeouts.ts';
import { useFormat } from '../../i18n/format.ts';
import { canvasToPng, downloadBlob } from '../../lib/download.ts';
import { useBee } from '../../queenb/use-bee.ts';
import { useSound } from '../../sound/sound-context.ts';
import { STUDENT_PAGE, sheets } from '../../styles/sheets.ts';
import { MapLink } from '../stage/kit/EndLinks.tsx';
import { QueenBEnding } from '../stage/kit/QueenBLines.tsx';
import stageQueenbExtra from '../stage/kit/stage-queenb-extra.css?inline';
import stageQueenb from '../stage/kit/stage-queenb.css?inline';
import {
  CERTIFICATE_FONTS,
  CERTIFICATE_HEIGHT,
  CERTIFICATE_WIDTH,
  drawCertificate,
  type CertificateTexts,
} from './certificate.ts';
import { certificateSkills } from './certificate-skills.ts';
import page from './certificate.css?inline';

const SHEETS = [...STUDENT_PAGE, sheets.effects, page, stageQueenb, stageQueenbExtra];

/* The name field is focused a moment after the certificate appears */
const FOCUS_NAME_MS = 400;
const NAME_MAX_LENGTH = 28;
const DATE_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'numeric', year: 'numeric' };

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
 * /units/:unitId/certificate : QueenB, the name form and the certificate drawn with the name, to download. If the
 * browser cannot make the file, the image is shown with how to save it (#saved). The route's loader has already
 * sent a player whose unit is not finished back to the map
 */
export function CertificatePage() {
  const { t, i18n } = useTranslation();
  usePageStyles(SHEETS);
  const format = useFormat();
  const sound = useSound();
  const timeouts = useTimeouts();
  const { unitId } = useParams();
  if (unitId === undefined) throw new Error('The certificate route was reached without its loader');
  const { data: view } = useSuspenseQuery(unitQuery(unitId));
  const unit = useUnitContent(view);
  const { data: content } = useContent('certificate');
  const { scores } = useBee();
  const skills = certificateSkills(unit, content);
  /* What she earned in the unit: the best of every stage */
  const xp = scores.filter((score) => score.unitId === unit.id).reduce((sum, score) => sum + score.bestXp, 0);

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
      title: t('app.certificate.title'),
      certify: t('app.certificate.certify'),
      completed: t('app.certificate.completed', { count: STAGE_COUNT, unit: unit.title }),
      stages: t('app.certificate.stages'),
      date: t('app.certificate.date', { date: format.date(new Date(), DATE_FORMAT) }),
      xp: t('app.certificate.xp', { xp }),
      demo: t('app.certificate.demo'),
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
      setError(t('app.certificate.nameNeeded'));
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
    const fileName = `${t('app.certificate.fileName', { name: name.trim() || 'BeeSafe' })}.png`;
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
    <>
      <title>{t('app.certificate.pageTitle')}</title>
      <StudentHeader />
      <main className="wrap">
        <section className="cert box on" id="cert">
          <QueenBEnding />
          <span className="demo">{t('app.certificate.unitDone')}</span>
          <h2>{t('app.certificate.finished', { title: unit.title })}</h2>
          <p>{t('app.certificate.lead')}</p>
          <form className="nameform" id="nameform" noValidate onSubmit={create}>
            <input
              ref={nameRef}
              type="text"
              id="name"
              value={name}
              maxLength={NAME_MAX_LENGTH}
              placeholder={t('app.certificate.yourName')}
              aria-label={t('app.certificate.yourName')}
              autoComplete="given-name"
              aria-invalid={error ? true : undefined}
              aria-describedby="err"
              onChange={(event) => {
                setName(event.target.value);
              }}
            />
            <button className="btn" type="submit">
              {drawn ? t('app.certificate.updateName') : t('app.certificate.create')}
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
              aria-label={t('app.certificate.label')}
            />
          </div>
          <div className={fallbackImage ? 'saved on' : 'saved'} id="saved">
            <b>{t('app.certificate.ready')}</b> <span>{t('app.certificate.saveHelp')}</span>
            {fallbackImage && <img src={fallbackImage} alt={t('app.certificate.imageAlt')} />}
          </div>
          <div className="done" id="certBtns" hidden={!drawn}>
            <button type="button" className="btn" id="dl" onClick={download}>
              {t('app.certificate.download')}
            </button>
            <MapLink />
          </div>
        </section>
      </main>
    </>
  );
}
